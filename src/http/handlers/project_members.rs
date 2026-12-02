use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::{InvalidInput, invalid};

use crate::http::handlers::projects;
use crate::models::{Project, ProjectMember, ProjectPolicy, Role, User};

#[laravel::input]
#[validate(authorize(ProjectPolicy::manage_members, route("project")))]
pub struct StoreMember {
    #[transform(lowercase)]
    #[validate(required, email, exists(User::email).message("No user is registered with this email."))]
    email: String,
    role: Role,
}

#[laravel::input]
#[validate(authorize(ProjectPolicy::manage_members, route("project")))]
pub struct UpdateMember {
    role: Role,
}

pub async fn store(project: Project, Valid(form): Valid<StoreMember>) -> laravel::Result<Redirect> {
    let user = User::first_where(User::email.eq(&form.email))
        .await?
        .expect("the exists rule found the user");

    if project.role_of(&user).await?.is_some() {
        invalid!(email => "This user is already a member of the project.");
    }

    create!(ProjectMember {
        project_id: project.id,
        user_id: user.id,
        role: form.role,
    })
    .await?;

    Ok(redirect!(projects::show, &project))
}

pub async fn update(
    project: Project,
    Params((_, member)): Params<(String, i64)>,
    Valid(form): Valid<UpdateMember>,
) -> laravel::Result<Redirect> {
    let mut member = find(&project, member).await?;

    if form.role != Role::Manager {
        ensure_another_manager(&project, &member, "role").await?;
    }

    update!(member { role: form.role }).await?;

    Ok(redirect!(projects::show, &project))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Params((_, member)): Params<(String, i64)>,
) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::manage_members, &project).await?;

    let member = find(&project, member).await?;

    ensure_another_manager(&project, &member, "member").await?;

    member.delete().await?;

    Ok(redirect!(projects::show, &project))
}

/// Finds a member of this project, so another project's member ID can't be changed through it.
async fn find(project: &Project, id: i64) -> laravel::Result<ProjectMember> {
    ProjectMember::query()
        .filter(ProjectMember::id.eq(id) & ProjectMember::project_id.eq(project.id))
        .first_or_fail()
        .await
}

async fn ensure_another_manager(project: &Project, member: &ProjectMember, field: &str) -> laravel::Result<()> {
    if member.role != Role::Manager {
        return Ok(());
    }

    let managers = ProjectMember::query()
        .filter(ProjectMember::project_id.eq(project.id) & ProjectMember::role.eq(Role::Manager))
        .count()
        .await?;

    if managers > 1 {
        return Ok(());
    }

    let mut errors = InvalidInput::new();
    errors.add(field, "A project needs at least one manager.");

    Err(errors.into())
}
