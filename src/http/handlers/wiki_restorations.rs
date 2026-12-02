use laravel::model::update;
use laravel::prelude::*;

use crate::http::handlers::wiki_pages;
use crate::http::toast::Toast;
use crate::models::{Edit, Project, User, WikiPage, WikiPagePolicy, WikiRevision};

/// Brings an earlier version back as the page's newest revision, so nothing in the history is lost.
pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    mut wiki_page: WikiPage,
    wiki_revision: WikiRevision,
) -> laravel::Result<Redirect> {
    user.authorize(WikiPagePolicy::update, &wiki_page).await?;

    update!(wiki_page {
        title: wiki_revision.title.clone(),
        body: wiki_revision.body.clone(),
        user_id: Some(user.id),
    })
    .await?;
    wiki_page
        .keep_revision(Edit {
            user: &user,
            summary: None,
            restored_from: Some(wiki_revision.number),
        })
        .await?;
    Toast::success("Revision restored")
        .description(":title is back to revision :number.")
        .with("title", &wiki_page.title)
        .with("number", wiki_revision.number)
        .flash()?;

    Ok(redirect!(wiki_pages::show, &project, &wiki_page))
}
