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
    /// The start of the comment a reply or mention came in, as plain text.
    excerpt: Option<String>,
    created_at: Timestamp,
}

/// How much of a comment the inbox quotes.
const EXCERPT: usize = 160;

/// A comment as one plain line: markdown marks dropped, spaces collapsed, cut at a word.
fn excerpt(body: &str) -> String {
    let plain: String = body
        .chars()
        .filter(|c| !matches!(c, '*' | '_' | '`' | '#' | '>' | '~'))
        .collect();
    let line = plain.split_whitespace().collect::<Vec<_>>().join(" ");
    if line.chars().count() <= EXCERPT {
        return line;
    }

    let cut: String = line.chars().take(EXCERPT).collect();
    let cut = cut.rsplit_once(' ').map_or(cut.as_str(), |(head, _)| head);
    format!("{cut}…")
}

impl InboxEntry {
    /// Expects the actor, the comment and the issue with its project to be loaded.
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
            excerpt: notification.comment.as_ref().map(|comment| excerpt(&comment.body)),
            created_at: notification.created_at,
        }
    }
}
