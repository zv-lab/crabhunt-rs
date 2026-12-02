use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Comment, Issue, Status, User};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum NotificationKind {
    Assigned,
    Moved,
    Commented,
    Mentioned,
}

/// An entry in a user's inbox: someone else assigned, moved or commented on an issue they take part in, or mentioned them.
#[model]
pub struct Notification {
    pub id: i64,
    pub user_id: i64,
    pub issue_id: i64,
    /// Empty once the user who acted is deleted; the entry stays in the inbox.
    pub actor_id: Option<i64>,
    pub kind: NotificationKind,
    /// The status the issue moved to, for `Moved` entries.
    pub status: Option<Status>,
    /// The comment a reply or mention came in; empty for mentions in the description, or once it is deleted.
    pub comment_id: Option<i64>,
    pub read_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub user: BelongsTo<User>,
    #[belongs_to]
    pub issue: BelongsTo<Issue>,
    #[belongs_to(foreign_key = "actor_id")]
    pub actor: BelongsTo<Option<User>>,
    #[belongs_to]
    pub comment: BelongsTo<Option<Comment>>,
}

pub struct NotificationPolicy;

#[policy]
impl NotificationPolicy {
    pub fn update(user: &User, notification: &Notification) -> bool {
        notification.user_id == user.id
    }
}

#[factory(Notification)]
pub struct NotificationFactory;

impl NotificationFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Notification> {
        create!(Notification {
            user: User::factory(),
            issue: Issue::factory(),
            kind: NotificationKind::Commented,
        })
    }
}
