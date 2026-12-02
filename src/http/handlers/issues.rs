use laravel::db;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::storage;
use laravel::validation::invalid;
use serde::Serialize;
use serde_json::json;

use crate::http::handlers::projects;
use crate::http::resources::{Activity, AttachmentFile};
use crate::http::toast::Toast;
use crate::models::{
    Attachment, Category, CommentPolicy, FieldChange, Issue, IssuePolicy, NotificationKind, Priority, Project,
    ProjectMember, ProjectPolicy, Role, Severity, User, WikiPage,
};
use crate::notifications::IssueUpdate;
use crate::plugins::wasm::IssueEvent;

#[laravel::input(fills = Issue)]
#[validate(authorize(IssuePolicy::create, route("project")))]
pub struct StoreIssue {
    #[validate(required, max_length(255))]
    title: String,
    description: Option<String>,
    category: Category,
    priority: Priority,
    severity: Severity,
    assignee_id: Option<i64>,
    #[fill(skip)]
    #[serde(default)]
    #[validate(max_items(5), max_kilobytes(10240))]
    attachments: Vec<UploadedFile>,
}

#[laravel::input(fills = Issue)]
#[validate(authorize(IssuePolicy::update, route("issue")))]
pub struct UpdateIssue {
    #[validate(required, max_length(255))]
    title: String,
    description: Option<String>,
    category: Category,
    priority: Priority,
    severity: Severity,
    assignee_id: Option<i64>,
    #[fill(skip)]
    #[serde(default)]
    #[validate(max_items(5), max_kilobytes(10240))]
    attachments: Vec<UploadedFile>,
}

/// Someone an issue can be assigned to.
#[derive(Serialize)]
struct Assignee {
    id: i64,
    name: String,
}

pub async fn create(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    user.authorize(IssuePolicy::create, &project).await?;

    Ok(inertia::render(
        "Issues/Create",
        props! {
            manages => user.can(ProjectPolicy::update, &project).await?,
            assignees => assignees(&project).await?,
            people => ProjectMember::people(project.id).await?,
            pages => WikiPage::links(project.id).await?,
            project,
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Valid(form): Valid<StoreIssue>,
) -> laravel::Result<Redirect> {
    ensure_assignable(&project, form.assignee_id).await?;
    let uploads = Attachment::check(form.attachments.clone()).await?;

    let issue = db::transaction(async |_| {
        // Locking the project hands out each number once, even when two issues are reported at the same moment.
        let mut locked = Project::query()
            .filter(Project::id.eq(project.id))
            .lock_for_update()
            .first_or_fail()
            .await?;
        update!(locked { last_issue_number += 1 }).await?;

        create!(Issue {
            project_id: project.id,
            number: locked.last_issue_number,
            reporter_id: user.id,
            ..&form
        })
        .await
    })
    .await?;
    Attachment::store_all(uploads, &issue, None, &user).await?;
    Toast::success("Issue reported")
        .description(":issue · :title")
        .with("issue", format!("{}-{}", project.key, issue.number))
        .with("title", &issue.title)
        .flash()?;

    IssueUpdate::new(&project, &issue, &user, NotificationKind::Assigned)?
        .queue_for([issue.assignee_id])
        .await?;
    IssueUpdate::mentions(
        &project,
        &issue,
        &user,
        None,
        None,
        issue.description.as_deref().unwrap_or_default(),
    )
    .await?;
    IssueEvent::new(&project, &issue, &user)
        .await?
        .announce("issue.created")
        .await?;

    Ok(redirect!(show, &project, &issue))
}

pub async fn show(Authenticated(user): Authenticated<User>, project: Project, issue: Issue) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let issue = Issue::query()
        .filter(Issue::id.eq(issue.id))
        .with((Issue::reporter, Issue::assignee))
        .first_or_fail()
        .await?;

    let (attachments, mut comment_files) = AttachmentFile::for_issue(&project, &issue, &user).await?;

    let can_update = user.can(IssuePolicy::update, &issue).await?;
    let can = json!({
        "update": can_update,
        "delete": user.can(IssuePolicy::delete, &issue).await?,
        "comment": user.can(CommentPolicy::create, &issue).await?,
    });

    Ok(inertia::render(
        "Issues/Show",
        props! {
            issue => json!({
                "number": issue.number,
                "reference": format!("{}-{}", project.key, issue.number),
                "title": issue.title,
                "description": issue.description,
                "category": issue.category,
                "priority": issue.priority,
                "severity": issue.severity,
                "status": issue.status,
                "reporter": issue.reporter.name,
                "assignee": issue.assignee.as_ref().map(|assignee| &assignee.name),
                "assignee_id": issue.assignee_id,
                "created_at": issue.created_at,
                "updated_at": issue.updated_at,
            }),
            moves => issue.moves_for(&user).await?,
            people => ProjectMember::people(project.id).await?,
            pages => WikiPage::links(project.id).await?,
            // Only people who may reassign the issue pick from the list.
            assignees => if can_update { assignees(&project).await? } else { Vec::new() },
            neighbours => json!({
                "previous": neighbour(&issue, Issue::number.lt(issue.number), Issue::number.desc()).await?,
                "next": neighbour(&issue, Issue::number.gt(issue.number), Issue::number.asc()).await?,
            }),
            manages => user.can(ProjectPolicy::update, &project).await?,
            activity => Activity::for_issue(&issue, &user, &mut comment_files).await?,
            attachments,
            project,
            can,
        },
    ))
}

pub async fn edit(Authenticated(user): Authenticated<User>, project: Project, issue: Issue) -> laravel::Result<Page> {
    user.authorize(IssuePolicy::update, &issue).await?;
    let (attachments, _) = AttachmentFile::for_issue(&project, &issue, &user).await?;

    Ok(inertia::render(
        "Issues/Edit",
        props! {
            manages => user.can(ProjectPolicy::update, &project).await?,
            assignees => assignees(&project).await?,
            people => ProjectMember::people(project.id).await?,
            pages => WikiPage::links(project.id).await?,
            project,
            issue,
            attachments,
        },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    project: Project,
    mut issue: Issue,
    Valid(form): Valid<UpdateIssue>,
) -> laravel::Result<Redirect> {
    ensure_assignable(&project, form.assignee_id).await?;
    let uploads = Attachment::check(form.attachments.clone()).await?;

    let before = issue.clone();
    db::transaction(async |_| {
        update!(issue { ..&form }).await?;
        record_changes(&before, &issue, &user).await
    })
    .await?;
    Attachment::store_all(uploads, &issue, None, &user).await?;
    Toast::success("Changes saved")
        .description(":issue is up to date.")
        .with("issue", format!("{}-{}", project.key, issue.number))
        .flash()?;

    tell_new_assignee(&project, &before, &issue, &user).await?;
    IssueUpdate::mentions(
        &project,
        &issue,
        &user,
        None,
        Some(before.description.as_deref().unwrap_or_default()),
        issue.description.as_deref().unwrap_or_default(),
    )
    .await?;

    Ok(redirect!(show, &project, &issue))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    issue: Issue,
) -> laravel::Result<Redirect> {
    user.authorize(IssuePolicy::delete, &issue).await?;

    let files = format!("attachments/{}", issue.id);
    let reference = format!("{}-{}", project.key, issue.number);
    issue.delete().await?;
    storage::delete_directory(&files).await?;
    Toast::info("Issue deleted")
        .description(":issue and its files were removed.")
        .with("issue", reference)
        .flash()?;

    Ok(redirect!(projects::show, &project))
}

/// Lets the person the issue now belongs to know, when it changed hands.
pub(crate) async fn tell_new_assignee(
    project: &Project,
    before: &Issue,
    after: &Issue,
    user: &User,
) -> laravel::Result<()> {
    if after.assignee_id != before.assignee_id {
        IssueUpdate::new(project, after, user, NotificationKind::Assigned)?
            .queue_for([after.assignee_id])
            .await?;
    }

    Ok(())
}

/// The issue just before or after this one in its project, for stepping through them.
async fn neighbour(
    issue: &Issue,
    side: laravel::db::Condition,
    order: laravel::db::Order,
) -> laravel::Result<Option<serde_json::Value>> {
    let found = Issue::query()
        .filter(Issue::project_id.eq(issue.project_id) & side)
        .order_by(order)
        .first()
        .await?;

    Ok(found.map(|issue| json!({ "number": issue.number, "title": issue.title })))
}

/// Writes one history entry for each field the edit changed.
pub(crate) async fn record_changes(before: &Issue, after: &Issue, user: &User) -> laravel::Result<()> {
    let mut changes: Vec<(&str, Option<String>, Option<String>)> = Vec::new();

    if before.title != after.title {
        changes.push(("title", Some(before.title.clone()), Some(after.title.clone())));
    }
    if before.description != after.description {
        changes.push(("description", None, None));
    }
    for (field, old, new) in [
        ("category", wire(before.category), wire(after.category)),
        ("priority", wire(before.priority), wire(after.priority)),
        ("severity", wire(before.severity), wire(after.severity)),
    ] {
        if old != new {
            changes.push((field, old, new));
        }
    }
    if before.assignee_id != after.assignee_id {
        changes.push((
            "assignee",
            name_of(before.assignee_id).await?,
            name_of(after.assignee_id).await?,
        ));
    }

    for (field, old_value, new_value) in changes {
        create!(FieldChange {
            issue_id: after.id,
            user_id: Some(user.id),
            field: field.to_string(),
            old_value,
            new_value,
        })
        .await?;
    }

    Ok(())
}

/// The value as the page receives it, such as `in_progress`, so the page can show it in the viewer's language.
fn wire(value: impl Serialize) -> Option<String> {
    serde_json::to_value(value).ok()?.as_str().map(str::to_string)
}

async fn name_of(user: Option<i64>) -> laravel::Result<Option<String>> {
    let Some(user) = user else {
        return Ok(None);
    };

    User::query().filter(User::id.eq(user)).value(User::name).await
}

/// The members who work on issues: developers and managers.
async fn assignees(project: &Project) -> laravel::Result<Vec<Assignee>> {
    let mut assignees: Vec<Assignee> = ProjectMember::query()
        .filter(ProjectMember::project_id.eq(project.id) & ProjectMember::role.is_in([Role::Developer, Role::Manager]))
        .with(ProjectMember::user)
        .get()
        .await?
        .into_iter()
        .map(|member| Assignee {
            id: member.user_id,
            name: member.user.name.clone(),
        })
        .collect();
    assignees.sort_by(|a, b| a.name.cmp(&b.name));

    Ok(assignees)
}

pub(crate) async fn ensure_assignable(project: &Project, assignee: Option<i64>) -> laravel::Result<()> {
    let Some(assignee) = assignee else {
        return Ok(());
    };

    if ProjectMember::role_in(project.id, assignee).await? < Some(Role::Developer) {
        invalid!(assignee_id => "Only developers and managers of this project can be assigned.");
    }

    Ok(())
}
