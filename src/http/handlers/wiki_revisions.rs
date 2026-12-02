use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Project, ProjectMember, ProjectPolicy, User, WikiPage, WikiPagePolicy, WikiRevision};

/// Every saved version of a page, the newest first.
pub async fn index(
    Authenticated(user): Authenticated<User>,
    project: Project,
    wiki_page: WikiPage,
) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let revisions: Vec<_> = WikiRevision::query()
        .filter(WikiRevision::wiki_page_id.eq(wiki_page.id))
        .order_by(WikiRevision::number.desc())
        .with(WikiRevision::user)
        .get()
        .await?
        .into_iter()
        .map(|revision| {
            json!({
                "number": revision.number,
                "title": revision.title,
                "summary": revision.summary,
                "restored_from": revision.restored_from,
                "author": revision.user.as_ref().map(|user| &user.name),
                "created_at": revision.created_at,
            })
        })
        .collect();

    Ok(inertia::render(
        "Wiki/History",
        props! {
            manages => user.can(ProjectPolicy::update, &project).await?,
            pages => WikiPage::links(project.id).await?,
            page => json!({ "slug": wiki_page.slug, "title": wiki_page.title }),
            can_restore => user.can(WikiPagePolicy::update, &wiki_page).await?,
            revisions,
            project,
        },
    ))
}

/// One saved version, with the one before it so the page can show what changed.
pub async fn show(
    Authenticated(user): Authenticated<User>,
    project: Project,
    wiki_page: WikiPage,
    wiki_revision: WikiRevision,
) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let previous = WikiRevision::query()
        .filter(WikiRevision::wiki_page_id.eq(wiki_page.id) & WikiRevision::number.lt(wiki_revision.number))
        .order_by(WikiRevision::number.desc())
        .first()
        .await?;
    let latest = WikiRevision::query()
        .filter(WikiRevision::wiki_page_id.eq(wiki_page.id))
        .max(WikiRevision::number)
        .await?;
    let author = match wiki_revision.user_id {
        Some(id) => User::query().filter(User::id.eq(id)).value(User::name).await?,
        None => None,
    };

    Ok(inertia::render(
        "Wiki/Revision",
        props! {
            manages => user.can(ProjectPolicy::update, &project).await?,
            pages => WikiPage::links(project.id).await?,
            people => ProjectMember::people(project.id).await?,
            page => json!({ "slug": wiki_page.slug, "title": wiki_page.title }),
            revision => json!({
                "number": wiki_revision.number,
                "title": wiki_revision.title,
                "body": wiki_revision.body,
                "summary": wiki_revision.summary,
                "restored_from": wiki_revision.restored_from,
                "author": author,
                "created_at": wiki_revision.created_at,
                "is_latest": Some(wiki_revision.number) == latest,
            }),
            previous => previous.map(|previous| json!({
                "number": previous.number,
                "title": previous.title,
                "body": previous.body,
            })),
            can_restore => user.can(WikiPagePolicy::update, &wiki_page).await?,
            project,
        },
    ))
}
