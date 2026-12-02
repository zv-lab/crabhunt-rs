use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::http::resources::ProjectSummary;
use crate::models::{Project, ProjectMember, User};

#[laravel::auth::page(home)]
pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let joined = ProjectMember::query()
        .filter(ProjectMember::user_id.eq(user.id))
        .pluck(ProjectMember::project_id)
        .await?;

    let projects = Project::query()
        .filter(Project::id.is_in(joined))
        .order_by(Project::updated_at.desc())
        .get()
        .await?;

    Ok(inertia::render(
        "Dashboard",
        props! { projects => ProjectSummary::list(projects, &user).await? },
    ))
}
