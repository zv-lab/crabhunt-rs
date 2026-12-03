use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::http::handlers::announcements::rows;
use crate::models::{Announcement, Project, ProjectPolicy, User};
use crate::plugins::announcements::ensure_on;

/// A project's announcements, for the people who write them.
pub async fn index(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    ensure_on().await?;
    if !Announcement::writable_by(&user, Some(project.id)).await? {
        return Err(laravel::abort(403));
    }

    let announcements = Announcement::query()
        .filter(Announcement::project_id.eq(project.id))
        .with(Announcement::project)
        .order_by(Announcement::id.desc())
        .get()
        .await?;

    Ok(inertia::render(
        "Projects/Announcements",
        props! {
            announcements => rows(announcements).await?,
            manages => user.can(ProjectPolicy::update, &project).await?,
            project,
        },
    ))
}
