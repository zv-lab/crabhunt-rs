use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::{InvalidInput, invalid};
use serde::Serialize;

use crate::http::handlers::projects;
use crate::http::toast::Toast;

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

#[derive(Serialize)]
struct Member {
    id: i64,
    role: Role,
    name: String,
    email: String,
    joined_at: Timestamp,
}

pub async fn index(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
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
            joined_at: member.created_at,
        })
        .collect();
    members.sort_by(|a, b| b.role.cmp(&a.role).then_with(|| a.name.cmp(&b.name)));

    let manages = user.can(ProjectPolicy::manage_members, &project).await?;

    Ok(inertia::render(
        "Projects/Members",
        props! {
            role => project.role_of(&user).await?,
            project,
            members,
            can => serde_json::json!({ "update": manages, "manageMembers": manages }),
        },
    ))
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
    Toast::success("Member added")
        .description(":name joined as :role.")
        .with("name", user.name)
        .term("role", form.role.label())
        .flash()?;

    Ok(redirect!(index, &project))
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
    let user = User::find_or_fail(member.user_id).await?;
    Toast::success("Role updated")
        .description(":name is now a :role.")
        .with("name", user.name)
        .term("role", form.role.label())
        .flash()?;

    Ok(redirect!(index, &project))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Params((_, member)): Params<(String, i64)>,
) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::manage_members, &project).await?;

    let member = find(&project, member).await?;

    ensure_another_manager(&project, &member, "member").await?;

    let removed = User::find_or_fail(member.user_id).await?;
    member.delete().await?;

    // Leaving can take away access to this page, so whoever left lands on their projects instead.
    if removed.id == user.id {
        Toast::info("You left the project")
            .description(":project is no longer in your projects.")
            .with("project", &project.name)
            .flash()?;

        return Ok(redirect!(projects::index));
    }

    Toast::info("Member removed")
        .description(":name no longer has access to :project.")
        .with("name", removed.name)
        .with("project", &project.name)
        .flash()?;

    Ok(redirect!(index, &project))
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
