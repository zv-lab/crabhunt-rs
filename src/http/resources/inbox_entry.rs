use laravel::time::Timestamp;
use serde::Serialize;

use crate::models::{Notification, NotificationKind, Status};

/// A notification as the inbox lists it; the page words the sentence in the reader's language.
#[derive(Serialize)]
pub struct InboxEntry {
    id: i64,
    kind: NotificationKind,
    status: Option<Status>,
    actor: Option<String>,
    reference: String,
    title: String,
    read: bool,
    created_at: Timestamp,
}

impl InboxEntry {
    /// Expects the actor and the issue with its project to be loaded.
    pub fn new(notification: Notification) -> Self {
        let issue = &*notification.issue;

        Self {
            id: notification.id,
            kind: notification.kind,
            status: notification.status,
            actor: notification.actor.as_ref().map(|user| user.name.clone()),
            reference: format!("{}-{}", issue.project.key, issue.number),
            title: issue.title.clone(),
            read: notification.read_at.is_some(),
            created_at: notification.created_at,
        }
    }
}
