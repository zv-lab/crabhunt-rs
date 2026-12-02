use laravel::prelude::*;
use laravel::storage::{self, FileResponse};

use crate::http::handlers::issues;
use crate::http::toast::Toast;
use crate::models::{Attachment, AttachmentPolicy, Issue, Project, ProjectPolicy, User};

#[laravel::query]
pub struct FileOptions {
    /// Saves the file instead of showing it in the browser.
    #[default]
    pub(crate) download: bool,
}

pub async fn show(
    Authenticated(user): Authenticated<User>,
    project: Project,
    _issue: Issue,
    attachment: Attachment,
    Query(options): Query<FileOptions>,
) -> laravel::Result<FileResponse> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let file = if options.download {
        storage::download(&attachment.path)?
    } else {
        storage::response(&attachment.path)?
    };

    Ok(file.name(attachment.name).content_type(attachment.mime))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    issue: Issue,
    attachment: Attachment,
) -> laravel::Result<Redirect> {
    user.authorize(AttachmentPolicy::delete, &attachment).await?;

    storage::delete(&attachment.path).await?;
    let name = attachment.name.clone();
    attachment.delete().await?;
    Toast::info(":name removed").with("name", name).flash()?;

    Ok(redirect!(issues::show, &project, &issue))
}
