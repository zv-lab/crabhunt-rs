use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Project, ProjectMember, Role, User};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Category {
    #[default]
    Bug,
    Feature,
    Improvement,
    Task,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Priority {
    Low,
    #[default]
    Normal,
    High,
    Urgent,
}

/// How badly a bug hurts the people who hit it, independent of how soon it gets fixed.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Severity {
    Trivial,
    #[default]
    Minor,
    Major,
    Critical,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Status {
    #[default]
    New,
    InProgress,
    Resolved,
    Closed,
}

impl Status {
    pub fn is_done(self) -> bool {
        matches!(self, Status::Resolved | Status::Closed)
    }
}

#[model]
pub struct Issue {
    pub id: i64,
    pub project_id: i64,
    /// Counts up from 1 within each project, so the issue reads as `CRAB-12`.
    pub number: i32,
    pub title: String,
    pub description: Option<String>,
    #[default]
    pub category: Category,
    #[default]
    pub priority: Priority,
    #[default]
    pub severity: Severity,
    #[default]
    pub status: Status,
    pub reporter_id: i64,
    pub assignee_id: Option<i64>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub project: BelongsTo<Project>,
    #[belongs_to(foreign_key = "reporter_id")]
    pub reporter: BelongsTo<User>,
    #[belongs_to(foreign_key = "assignee_id")]
    pub assignee: BelongsTo<Option<User>>,
}

pub struct IssuePolicy;

#[policy]
impl IssuePolicy {
    pub async fn create(user: &User, project: &Project) -> laravel::Result<bool> {
        Ok(ProjectMember::role_in(project.id, user.id).await? >= Some(Role::Reporter))
    }

    /// Developers and managers may change any issue; reporters only the ones they reported.
    pub async fn update(user: &User, issue: &Issue) -> laravel::Result<bool> {
        let role = ProjectMember::role_in(issue.project_id, user.id).await?;

        Ok(role >= Some(Role::Developer) || (role >= Some(Role::Reporter) && issue.reporter_id == user.id))
    }

    pub async fn delete(user: &User, issue: &Issue) -> laravel::Result<bool> {
        Ok(ProjectMember::role_in(issue.project_id, user.id).await? == Some(Role::Manager))
    }
}

#[factory(Issue)]
pub struct IssueFactory;

impl IssueFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Issue> {
        create!(Issue {
            project: Project::factory(),
            reporter: User::factory(),
            number: fake.unique().number(1..1_000_000),
            title: fake.sentence(),
        })
    }
}
