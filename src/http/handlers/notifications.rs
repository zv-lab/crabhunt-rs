use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use serde::Serialize;

use crate::http::handlers::issues;
use crate::http::handlers::notification_reads::Selection;
use crate::http::resources::InboxEntry;
use crate::http::toast::Toast;
use crate::models::{Issue, Notification, NotificationKind, NotificationPolicy, Project, User};

const PER_PAGE: u64 = 20;

#[laravel::query]
#[derive(Serialize)]
pub struct InboxFilters {
    /// Only what the user hasn't opened yet.
    #[default]
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    unread: bool,
    /// Only the times someone mentioned the user.
    #[default]
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    mentions: bool,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<InboxFilters>,
) -> laravel::Result<Page> {
    let total = Notification::query()
        .filter(Notification::user_id.eq(user.id))
        .count()
        .await?;
    let mentions = Notification::query()
        .filter(Notification::user_id.eq(user.id) & Notification::kind.eq(NotificationKind::Mentioned))
        .count()
        .await?;
    let notifications = Notification::query()
        .filter(Notification::user_id.eq(user.id))
        .filter(filters.unread.then(|| Notification::read_at.is_null()))
        .filter(
            filters
                .mentions
                .then(|| Notification::kind.eq(NotificationKind::Mentioned)),
        )
        .with((
            Notification::actor,
            Notification::comment,
            Notification::issue.with(Issue::project),
        ))
        .order_by(Notification::id.desc())
        .paginate(PER_PAGE)
        .await?
        .map(InboxEntry::new)
        .appends(&filters)
        .on_each_side(1);

    Ok(inertia::render(
        "Notifications/Index",
        props! { notifications, total, mentions, filters, email_notifications => user.email_notifications },
    ))
}

/// Clears the picked notifications out of the inbox.
pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<Selection>,
) -> laravel::Result<Redirect> {
    let deleted = Notification::query()
        .filter(Notification::user_id.eq(user.id) & Notification::id.is_in(form.ids))
        .delete()
        .await?;
    Toast::info("Notifications deleted")
        .description(":count removed from your inbox.")
        .with("count", deleted.to_string())
        .flash()?;

    Ok(Redirect::back())
}

/// Opening a notification marks it read and takes the reader to its issue.
pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut notification: Notification,
) -> laravel::Result<Redirect> {
    user.authorize(NotificationPolicy::update, &notification).await?;

    if notification.read_at.is_none() {
        update!(notification {
            read_at: laravel::now()
        })
        .await?;
    }

    let issue = Issue::find_or_fail(notification.issue_id).await?;
    let project = Project::find_or_fail(issue.project_id).await?;

    Ok(match notification.comment_id {
        Some(comment) => Redirect::to(format!("{}#comment-{comment}", route!(issues::show, &project, &issue)?)),
        None => redirect!(issues::show, &project, &issue),
    })
}
