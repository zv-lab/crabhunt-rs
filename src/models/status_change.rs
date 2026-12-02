use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Issue, Status, User};

/// One step in an issue's history: who moved it, between which statuses, and why.
#[model]
pub struct StatusChange {
    pub id: i64,
    pub issue_id: i64,
    /// Empty once the user who made the change is deleted; the change itself stays in the history.
    pub user_id: Option<i64>,
    pub from_status: Status,
    pub to_status: Status,
    pub note: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub issue: BelongsTo<Issue>,
    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
}
