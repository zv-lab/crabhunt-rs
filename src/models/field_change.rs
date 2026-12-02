use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Issue, User};

/// One edited field of an issue. Values are kept as the page shows them at the time of the edit,
/// such as the assignee's name, so the history still reads right after people are renamed or removed.
/// The description is too long to repeat, so only the fact that it changed is kept.
#[model]
pub struct FieldChange {
    pub id: i64,
    pub issue_id: i64,
    pub user_id: Option<i64>,
    pub field: String,
    pub old_value: Option<String>,
    pub new_value: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub issue: BelongsTo<Issue>,
    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
}
