use laravel::prelude::*;
use laravel::storage::{self, FileResponse};

use crate::http::handlers::attachments::FileOptions;
use crate::http::handlers::wiki_pages;
use crate::http::toast::Toast;
use crate::models::{Project, ProjectPolicy, User, WikiFile, WikiPage, WikiPagePolicy};

pub async fn show(
    Authenticated(user): Authenticated<User>,
    project: Project,
    _wiki_page: WikiPage,
    wiki_file: WikiFile,
    Query(options): Query<FileOptions>,
) -> laravel::Result<FileResponse> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let file = if options.download {
        storage::download(&wiki_file.path)?
    } else {
        storage::response(&wiki_file.path)?
    };

    Ok(file.name(wiki_file.name).content_type(wiki_file.mime))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    wiki_page: WikiPage,
    wiki_file: WikiFile,
) -> laravel::Result<Redirect> {
    user.authorize(WikiPagePolicy::update, &wiki_page).await?;

    storage::delete(&wiki_file.path).await?;
    let name = wiki_file.name.clone();
    wiki_file.delete().await?;
    Toast::info(":name removed").with("name", name).flash()?;

    Ok(redirect!(wiki_pages::edit, &project, &wiki_page))
}
