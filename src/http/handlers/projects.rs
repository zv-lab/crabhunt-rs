use laravel::db::{self, Condition};
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::storage;

use crate::http::handlers::pushes;
use crate::http::toast::Toast;
use serde::Serialize;
use serde_json::json;

use crate::http::resources::{IssueSummary, ProjectSummary};
use crate::models::{
    Issue, IssuePolicy, Project, ProjectMember, ProjectPolicy, Role, Status, User, Visibility, WikiPage,
};

#[laravel::input(fills = Project)]
#[validate(authorize(ProjectPolicy::create))]
pub struct StoreProject {
    #[transform(uppercase)]
    #[validate(required, min_length(2), max_length(10), alpha_num, ascii, unique(Project::key))]
    key: String,
    #[validate(required, max_length(255))]
    name: String,
    description: Option<String>,
    #[validate(url, max_length(255))]
    repository_url: Option<String>,
    visibility: Visibility,
}

/// The key is left out: issue references such as `CRAB-12` must keep working.
#[laravel::input(fills = Project)]
#[validate(authorize(ProjectPolicy::update, route("project")))]
pub struct UpdateProject {
    #[validate(required, max_length(255))]
    name: String,
    description: Option<String>,
    #[validate(url, max_length(255))]
    repository_url: Option<String>,
    visibility: Visibility,
}

#[laravel::query]
#[derive(Serialize)]
pub struct IssueFilters {
    status: Option<Status>,
    /// Only the issues assigned to the viewer.
    #[default]
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    mine: bool,
    #[default]
    #[validate(max_length(100))]
    #[serde(skip_serializing_if = "String::is_empty")]
    q: String,
}

impl IssueFilters {
    /// Whatever narrows the issues down besides their status: the viewer's own, and the search,
    /// which matches a title or a reference such as `CRAB-12`.
    pub fn narrowing(&self, user: &User) -> Condition {
        let search = self.q.trim();
        let matches = (!search.is_empty()).then(|| {
            let reference = search
                .rsplit('-')
                .next()
                .and_then(|number| number.parse::<i32>().ok())
                .map(|number| Issue::number.eq(number));
            db::any([Some(Issue::title.contains(search)), reference])
        });

        db::all([self.mine.then(|| Issue::assignee_id.eq(user.id)), matches])
    }
}

/// Enough to fill a screen or two; the filters and search narrow the rest down.
const ISSUES_PER_PAGE: u64 = 20;

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let joined = ProjectMember::query()
        .filter(ProjectMember::user_id.eq(user.id))
        .pluck(ProjectMember::project_id)
        .await?;

    let projects = Project::query()
        .filter(Project::visibility.eq(Visibility::Public) | Project::id.is_in(joined))
        .order_by(Project::name)
        .get()
        .await?;

    Ok(inertia::render(
        "Projects/Index",
        props! { projects => ProjectSummary::list(projects, &user).await? },
    ))
}

pub async fn create(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::create, ()).await?;

    Ok(inertia::render("Projects/Create", props! {}))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<StoreProject>,
) -> laravel::Result<Redirect> {
    let project = db::transaction(async |_| {
        let project = create!(Project { ..form }).await?;

        create!(ProjectMember {
            project_id: project.id,
            user_id: user.id,
            role: Role::Manager,
        })
        .await?;

        Ok(project)
    })
    .await?;
    Toast::success("Project created")
        .description(":name is ready. Invite your team from the Members tab.")
        .with("name", &project.name)
        .flash()?;

    Ok(redirect!(show, &project))
}

pub async fn show(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Query(filters): Query<IssueFilters>,
) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let statuses = Issue::query()
        .filter(Issue::project_id.eq(project.id))
        .pluck(Issue::status)
        .await?;
    let count = |wanted: Status| statuses.iter().filter(|status| **status == wanted).count();
    let mine = Issue::query()
        .filter(Issue::project_id.eq(project.id) & Issue::assignee_id.eq(user.id))
        .count()
        .await?;
    let stats = json!({
        "total": statuses.len(),
        "mine": mine,
        "new": count(Status::New),
        "inProgress": count(Status::InProgress),
        "resolved": count(Status::Resolved),
        "closed": count(Status::Closed),
    });

    let issues = Issue::query()
        .filter(Issue::project_id.eq(project.id))
        .filter(filters.status.map(|status| Issue::status.eq(status)))
        .filter(filters.narrowing(&user))
        .with(Issue::assignee)
        .order_by(Issue::number.desc())
        .paginate(ISSUES_PER_PAGE)
        .await?
        .map(|issue| IssueSummary::new(&project, issue))
        .appends(&filters)
        .on_each_side(1);

    let members = ProjectMember::query()
        .filter(ProjectMember::project_id.eq(project.id))
        .with(ProjectMember::user)
        .get()
        .await?
        .into_iter()
        .map(|member| member.user.name.clone())
        .collect::<Vec<_>>();

    let can = json!({
        "update": user.can(ProjectPolicy::update, &project).await?,
        "report": user.can(IssuePolicy::create, &project).await?,
    });

    Ok(inertia::render(
        "Projects/Show",
        props! {
            role => project.role_of(&user).await?,
            project,
            members,
            issues,
            stats,
            filters,
            can,
        },
    ))
}

pub async fn edit(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::update, &project).await?;

    let source = json!({
        "url": route!(pushes::store, &project)?,
        "secret": project.webhook_secret.as_deref(),
        "last_push_at": project.last_push_at,
    });

    Ok(inertia::render("Projects/Edit", props! { project, source }))
}

pub async fn update(mut project: Project, Valid(form): Valid<UpdateProject>) -> laravel::Result<Redirect> {
    update!(project { ..form }).await?;

    Toast::success("Project settings saved").flash()?;

    Ok(redirect!(edit, &project))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::delete, &project).await?;

    let issues = Issue::query()
        .filter(Issue::project_id.eq(project.id))
        .pluck(Issue::id)
        .await?;
    let pages = WikiPage::query()
        .filter(WikiPage::project_id.eq(project.id))
        .get()
        .await?;
    let name = project.name.clone();
    project.delete().await?;
    for issue in issues {
        storage::delete_directory(&format!("attachments/{issue}")).await?;
    }
    for page in pages {
        storage::delete_directory(&page.files_directory()).await?;
    }

    Toast::info("Project deleted")
        .description(":name and its issues are gone.")
        .with("name", name)
        .flash()?;

    Ok(redirect!(index))
}
