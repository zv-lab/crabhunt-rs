use laravel::model::{BelongsTo, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Issue, Project, User};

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

/// Whether `@name` stands on its own in the text, so `@Ann` doesn't count inside `@Anna` or `x@ann.dev`.
fn mentions(text: &str, name: &str) -> bool {
    let text = text.to_lowercase();
    let handle = format!("@{}", name.to_lowercase());

    text.match_indices(&handle).any(|(at, found)| {
        let before = text[..at].chars().next_back();
        let after = text[at + found.len()..].chars().next();
        before.is_none_or(|c| !c.is_alphanumeric()) && after.is_none_or(|c| !c.is_alphanumeric())
    })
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

/// A member as the `@` list and the mention card show them.
#[derive(Serialize)]
pub struct Person {
    pub id: i64,
    pub name: String,
    pub email: String,
    pub role: Role,
    /// Issues assigned to them that are still new or in progress.
    pub open_issues: usize,
}

impl ProjectMember {
    /// Everyone in the project, by name, who can be mentioned in its issues.
    pub async fn people(project_id: i64) -> laravel::Result<Vec<Person>> {
        let workload = Issue::open_work(project_id).await?;
        let mut people: Vec<Person> = Self::with_users(project_id)
            .await?
            .into_iter()
            .map(|member| Person {
                id: member.user_id,
                name: member.user.name.clone(),
                email: member.user.email.clone(),
                role: member.role,
                open_issues: workload.get(&member.user_id).copied().unwrap_or_default(),
            })
            .collect();
        people.sort_by(|a, b| a.name.cmp(&b.name));

        Ok(people)
    }

    /// The members a text mentions as `@Full Name`.
    pub async fn mentioned_in(project_id: i64, text: &str) -> laravel::Result<Vec<i64>> {
        if !text.contains('@') {
            return Ok(Vec::new());
        }

        Ok(Self::with_users(project_id)
            .await?
            .into_iter()
            .filter(|member| mentions(text, &member.user.name))
            .map(|member| member.user_id)
            .collect())
    }

    async fn with_users(project_id: i64) -> laravel::Result<Vec<ProjectMember>> {
        ProjectMember::query()
            .filter(ProjectMember::project_id.eq(project_id))
            .with(ProjectMember::user)
            .get()
            .await
    }

    /// The user's role in the project, or `None` when they aren't a member.
    pub async fn role_in(project_id: i64, user_id: i64) -> laravel::Result<Option<Role>> {
        ProjectMember::query()
            .filter(ProjectMember::project_id.eq(project_id) & ProjectMember::user_id.eq(user_id))
            .value(ProjectMember::role)
            .await
    }
}
