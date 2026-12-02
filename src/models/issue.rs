use std::collections::HashMap;

use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Attachment, Comment, Project, ProjectMember, Role, User};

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
    /// Every status, in the order an issue moves through them.
    pub const ALL: [Status; 4] = [Status::New, Status::InProgress, Status::Resolved, Status::Closed];

    /// The status as English text, for emails.
    pub fn label(self) -> &'static str {
        match self {
            Status::New => "New",
            Status::InProgress => "In progress",
            Status::Resolved => "Resolved",
            Status::Closed => "Closed",
        }
    }

    pub fn is_done(self) -> bool {
        matches!(self, Status::Resolved | Status::Closed)
    }

    /// The statuses an issue may move to from this one.
    pub fn next(self) -> &'static [Status] {
        match self {
            Status::New => &[Status::InProgress, Status::Closed],
            Status::InProgress => &[Status::Resolved, Status::New],
            Status::Resolved => &[Status::Closed, Status::InProgress],
            Status::Closed => &[Status::New],
        }
    }

    /// Moving back out of a done status says the work wasn't finished, so it needs a note explaining why.
    pub fn reopens(self, to: Status) -> bool {
        self.is_done() && !to.is_done()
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
    #[has_many]
    pub comments: HasMany<Comment>,
    #[has_many]
    pub attachments: HasMany<Attachment>,
}

impl Issue {
    /// How many issues still new or in progress each member of the project has assigned.
    pub async fn open_work(project_id: i64) -> laravel::Result<HashMap<i64, usize>> {
        let mut workload: HashMap<i64, usize> = HashMap::new();
        for assignee in Issue::query()
            .filter(
                Issue::project_id.eq(project_id)
                    & Issue::assignee_id.is_not_null()
                    & Issue::status.is_in([Status::New, Status::InProgress]),
            )
            .pluck(Issue::assignee_id)
            .await?
            .into_iter()
            .flatten()
        {
            *workload.entry(assignee).or_default() += 1;
        }

        Ok(workload)
    }

    /// Whether the user may move this issue to `to`. Developers drive the work forward, while the
    /// person who reported the issue (or a manager) confirms the fix and decides when to reopen it.
    pub async fn can_move_to(&self, user: &User, to: Status) -> laravel::Result<bool> {
        let role = ProjectMember::role_in(self.project_id, user.id).await?;

        Ok(self.allows_move(to, role, user.id))
    }

    /// The statuses the user may move this issue to right now.
    pub async fn moves_for(&self, user: &User) -> laravel::Result<Vec<Status>> {
        let role = ProjectMember::role_in(self.project_id, user.id).await?;

        Ok(self.moves(role, user.id))
    }

    /// The statuses someone with `role` in the project may move this issue to, for lists that
    /// look the role up once rather than for every issue.
    pub fn moves(&self, role: Option<Role>, user_id: i64) -> Vec<Status> {
        self.status
            .next()
            .iter()
            .copied()
            .filter(|&to| self.allows_move(to, role, user_id))
            .collect()
    }

    fn allows_move(&self, to: Status, role: Option<Role>, user_id: i64) -> bool {
        if !self.status.next().contains(&to) {
            return false;
        }

        let developer = role >= Some(Role::Developer);
        let verifier = role == Some(Role::Manager) || (role >= Some(Role::Reporter) && self.reporter_id == user_id);

        match (self.status, to) {
            (Status::Resolved, Status::Closed) | (Status::Closed, Status::New) => verifier,
            (Status::Resolved, Status::InProgress) => verifier || developer,
            _ => developer,
        }
    }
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
