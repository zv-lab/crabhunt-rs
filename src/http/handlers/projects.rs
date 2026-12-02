use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;

use crate::http::resources::ProjectSummary;
use crate::models::{Project, ProjectMember, ProjectPolicy, Role, User, Visibility};

#[laravel::input(fills = Project)]
#[validate(authorize(ProjectPolicy::create))]
pub struct StoreProject {
    #[transform(uppercase)]
    #[validate(required, min_length(2), max_length(10), alpha_num, ascii, unique(Project::key))]
    key: String,
    #[validate(required, max_length(255))]
    name: String,
    description: Option<String>,
    visibility: Visibility,
}

/// The key is left out: issue references such as `CRAB-12` must keep working.
#[laravel::input(fills = Project)]
#[validate(authorize(ProjectPolicy::update, route("project")))]
pub struct UpdateProject {
    #[validate(required, max_length(255))]
    name: String,
    description: Option<String>,
    visibility: Visibility,
}

#[derive(Serialize)]
struct Member {
    id: i64,
    role: Role,
    name: String,
    email: String,
}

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

    Ok(redirect!(show, &project))
}

pub async fn show(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let mut members: Vec<Member> = ProjectMember::query()
        .filter(ProjectMember::project_id.eq(project.id))
        .with(ProjectMember::user)
        .get()
        .await?
        .into_iter()
        .map(|member| Member {
            id: member.id,
            role: member.role,
            name: member.user.name.clone(),
            email: member.user.email.clone(),
        })
        .collect();
    members.sort_by(|a, b| b.role.cmp(&a.role).then_with(|| a.name.cmp(&b.name)));

    let manages = user.can(ProjectPolicy::manage_members, &project).await?;

    Ok(inertia::render(
        "Projects/Show",
        props! {
            project,
            members,
            role => project.role_of(&user).await?,
            can => serde_json::json!({ "update": manages, "manageMembers": manages }),
        },
    ))
}

pub async fn edit(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::update, &project).await?;

    Ok(inertia::render("Projects/Edit", props! { project }))
}

pub async fn update(mut project: Project, Valid(form): Valid<UpdateProject>) -> laravel::Result<Redirect> {
    update!(project { ..form }).await?;

    Ok(redirect!(show, &project))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::delete, &project).await?;

    project.delete().await?;

    Ok(redirect!(index))
}
