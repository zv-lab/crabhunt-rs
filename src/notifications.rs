use laravel::model::create;
use laravel::notification;
use laravel::notification::Receives;
use serde::{Deserialize, Serialize};

use crate::models::{Issue, Notification, NotificationKind, ProjectMember, Status, User};

/// The in-app inbox behind the bell: each message becomes a row its recipient reads on the notifications page.
#[derive(Clone, Copy)]
pub struct Inbox;

#[derive(Serialize, Deserialize)]
pub struct InboxMessage {
    pub issue_id: i64,
    pub actor_id: i64,
    pub kind: NotificationKind,
    pub status: Option<Status>,
}

#[notification::channel(name = "inbox")]
impl Inbox {
    async fn send(user_id: i64, message: InboxMessage) -> laravel::Result<()> {
        create!(Notification {
            user_id,
            issue_id: message.issue_id,
            actor_id: Some(message.actor_id),
            kind: message.kind,
            status: message.status,
        })
        .await?;

        Ok(())
    }
}

impl Receives<Inbox> for User {
    fn route(&self) -> Option<i64> {
        Some(self.id)
    }
}

/// Someone assigned, moved or commented on an issue the recipient takes part in.
pub struct IssueUpdate {
    pub issue_id: i64,
    pub project_id: i64,
    pub actor_id: i64,
    pub kind: NotificationKind,
    pub status: Option<Status>,
}

#[notification]
impl IssueUpdate {
    #[via(Inbox)]
    fn inbox(&self, _user: &User) -> InboxMessage {
        InboxMessage {
            issue_id: self.issue_id,
            actor_id: self.actor_id,
            kind: self.kind,
            status: self.status,
        }
    }
}

impl IssueUpdate {
    pub fn new(issue: &Issue, actor: &User, kind: NotificationKind) -> Self {
        Self {
            issue_id: issue.id,
            project_id: issue.project_id,
            actor_id: actor.id,
            kind,
            status: None,
        }
    }

    /// Queues the update for the given users who are still in the project, never for the person who acted.
    pub async fn queue_for(self, user_ids: impl IntoIterator<Item = Option<i64>>) -> laravel::Result<()> {
        let candidates: Vec<i64> = user_ids
            .into_iter()
            .flatten()
            .filter(|id| *id != self.actor_id)
            .collect();
        if candidates.is_empty() {
            return Ok(());
        }

        let members = ProjectMember::query()
            .filter(ProjectMember::project_id.eq(self.project_id) & ProjectMember::user_id.is_in(candidates))
            .pluck(ProjectMember::user_id)
            .await?;
        let recipients = User::query().filter(User::id.is_in(members)).get().await?;
        if recipients.is_empty() {
            return Ok(());
        }

        notification::to(recipients.as_slice()).queue(self).await?;

        Ok(())
    }
}
