use laravel::mail::{Address, Mailable};
use laravel::model::create;
use laravel::notification;
use laravel::notification::{Mail, Receives, ReceivesMail, Selected};
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use crate::http::handlers::issues;
use crate::i18n::Locale;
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
    /// Missing from messages queued before comments were linked.
    #[serde(default)]
    pub comment_id: Option<i64>,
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
            comment_id: message.comment_id,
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
/// Every line is already in the recipient's language.
#[derive(Mailable)]
#[mail(subject = "[{reference}] {summary}")]
pub struct IssueUpdateEmail {
    pub greeting: String,
    pub summary: String,
    pub reference: String,
    pub title: String,
    pub button: String,
    pub reason: String,
    pub url: String,
}

/// Someone assigned, moved or commented on an issue the recipient takes part in, or mentioned them in it.
pub struct IssueUpdate {
    pub issue_id: i64,
    pub project_id: i64,
    pub actor_id: i64,
    pub kind: NotificationKind,
    pub status: Option<Status>,
    pub comment_id: Option<i64>,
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
            comment_id: self.comment_id,
        }
    }

    fn mail(&self, user: &User) -> IssueUpdateEmail {
        let locale = user.locale.unwrap_or_default();

        IssueUpdateEmail {
            greeting: locale.trans("Hi :name,", &[("name", &user.name)]),
            summary: self.summary(locale),
            reference: self.reference.clone(),
            title: self.title.clone(),
            button: locale.trans("Open :issue", &[("issue", &self.reference)]),
            reason: locale.trans(
                if self.kind == NotificationKind::Mentioned {
                    "You get these emails when someone mentions you. You can turn them off on your notifications page."
                } else {
                    "You get these emails because you reported, were assigned to, or commented on this issue. You can turn them off on your notifications page."
                },
                &[],
            ),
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
            comment_id: None,
            actor: actor.name.clone(),
            reference: format!("{}-{}", project.key, issue.number),
            title: issue.title.clone(),
            url: route!(issues::show, project, issue)?,
        })
    }

    /// Ties the update to the comment it is about, so the inbox can quote it.
    pub fn in_comment(self, comment_id: Option<i64>) -> Self {
        Self { comment_id, ..self }
    }

    pub fn moved_to(self, status: Status) -> Self {
        Self {
            status: Some(status),
            ..self
        }
    }

    /// The same sentences the inbox shows, so both read alike.
    fn summary(&self, locale: Locale) -> String {
        let name = ("name", self.actor.as_str());
        match self.kind {
            NotificationKind::Assigned => locale.trans(":name assigned this issue to you", &[name]),
            NotificationKind::Moved => {
                let status = locale.trans(self.status.map_or("New", Status::label), &[]);
                locale.trans(":name moved this issue to :status", &[name, ("status", &status)])
            }
            NotificationKind::Commented => locale.trans(":name commented on this issue", &[name]),
            NotificationKind::Mentioned => locale.trans(":name mentioned you on this issue", &[name]),
        }
    }

    /// Tells the members a comment or description mentions, leaving out those its earlier version already did,
    /// and gives back who was told about, so they don't hear about the same text twice.
    pub async fn mentions(
        project: &Project,
        issue: &Issue,
        actor: &User,
        comment_id: Option<i64>,
        before: Option<&str>,
        after: &str,
    ) -> laravel::Result<Vec<i64>> {
        let already = match before {
            Some(before) => ProjectMember::mentioned_in(project.id, before).await?,
            None => Vec::new(),
        };
        let mentioned: Vec<i64> = ProjectMember::mentioned_in(project.id, after)
            .await?
            .into_iter()
            .filter(|id| !already.contains(id) && *id != actor.id)
            .collect();

        Self::new(project, issue, actor, NotificationKind::Mentioned)?
            .in_comment(comment_id)
            .queue_for(mentioned.iter().copied().map(Some))
            .await?;

        Ok(mentioned)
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
