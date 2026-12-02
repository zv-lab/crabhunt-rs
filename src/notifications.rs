use laravel::mail::{Address, Mailable};
use laravel::model::create;
use laravel::notification;
use laravel::notification::{Mail, Receives, ReceivesMail, Selected};
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use crate::http::handlers::issues;
use crate::models::{Issue, Notification, NotificationKind, Project, ProjectMember, Status, User};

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

impl ReceivesMail for User {
    fn mail_address(&self) -> Option<Address> {
        Some(Address::new(&self.email).with_name(&self.name))
    }
}

/// The email copy of an issue update, for people who keep email notifications on.
#[derive(Mailable)]
#[mail(subject = "[{reference}] {summary}")]
pub struct IssueUpdateEmail {
    pub name: String,
    pub summary: String,
    pub reference: String,
    pub title: String,
    pub url: String,
}

/// Someone assigned, moved or commented on an issue the recipient takes part in.
pub struct IssueUpdate {
    pub issue_id: i64,
    pub project_id: i64,
    pub actor_id: i64,
    pub kind: NotificationKind,
    pub status: Option<Status>,
    actor: String,
    reference: String,
    title: String,
    url: String,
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

    fn mail(&self, user: &User) -> IssueUpdateEmail {
        IssueUpdateEmail {
            name: user.name.clone(),
            summary: self.summary(),
            reference: self.reference.clone(),
            title: self.title.clone(),
            url: self.url.clone(),
        }
    }

    fn channels(&self, user: &User, channels: &mut Selected<Self, User>) {
        channels.add(Inbox);

        if user.email_notifications {
            channels.add(Mail);
        }
    }
}

impl IssueUpdate {
    pub fn new(project: &Project, issue: &Issue, actor: &User, kind: NotificationKind) -> laravel::Result<Self> {
        Ok(Self {
            issue_id: issue.id,
            project_id: issue.project_id,
            actor_id: actor.id,
            kind,
            status: None,
            actor: actor.name.clone(),
            reference: format!("{}-{}", project.key, issue.number),
            title: issue.title.clone(),
            url: route!(issues::show, project, issue)?,
        })
    }

    pub fn moved_to(self, status: Status) -> Self {
        Self {
            status: Some(status),
            ..self
        }
    }

    fn summary(&self) -> String {
        match self.kind {
            NotificationKind::Assigned => format!("{} assigned this issue to you.", self.actor),
            NotificationKind::Moved => format!(
                "{} moved this issue to {}.",
                self.actor,
                self.status.map_or("a new status", Status::label)
            ),
            NotificationKind::Commented => format!("{} commented on this issue.", self.actor),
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
