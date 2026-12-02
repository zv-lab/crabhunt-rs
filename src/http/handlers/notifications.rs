use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;

use crate::http::handlers::issues;
use crate::http::resources::InboxEntry;
use crate::models::{Issue, Notification, NotificationPolicy, Project, User};

const PER_PAGE: u64 = 20;

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let notifications = Notification::query()
        .filter(Notification::user_id.eq(user.id))
        .with((Notification::actor, Notification::issue.with(Issue::project)))
        .order_by(Notification::id.desc())
        .paginate(PER_PAGE)
        .await?
        .map(InboxEntry::new)
        .on_each_side(1);

    Ok(inertia::render(
        "Notifications/Index",
        props! { notifications, email_notifications => user.email_notifications },
    ))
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

    Ok(redirect!(issues::show, &project, &issue))
}
