use laravel::model::{BelongsTo, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Project, User};

/// What a member may do in a project, from least to most. Each role includes the ones before it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Role {
    Viewer,
    Reporter,
    Developer,
    Manager,
}

#[model]
pub struct ProjectMember {
    pub id: i64,
    pub project_id: i64,
    pub user_id: i64,
    pub role: Role,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub project: BelongsTo<Project>,
    #[belongs_to]
    pub user: BelongsTo<User>,
}

impl Role {
    /// The role as English text, for messages the page translates.
    pub fn label(self) -> &'static str {
        match self {
            Role::Viewer => "Viewer",
            Role::Reporter => "Reporter",
            Role::Developer => "Developer",
            Role::Manager => "Manager",
        }
    }
}

impl ProjectMember {
    /// The user's role in the project, or `None` when they aren't a member.
    pub async fn role_in(project_id: i64, user_id: i64) -> laravel::Result<Option<Role>> {
        ProjectMember::query()
            .filter(ProjectMember::project_id.eq(project_id) & ProjectMember::user_id.eq(user_id))
            .value(ProjectMember::role)
            .await
    }
}
