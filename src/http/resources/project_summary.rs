use std::collections::HashMap;

use laravel::db::{self, col};
use laravel::time::Timestamp;
use serde::Serialize;

use crate::models::{Project, ProjectMember, Role, Status, User};

/// How many issues of a project have one status, and when the latest of them changed.
#[derive(db::FromRow)]
struct StatusTally {
    project_id: i64,
    status: Status,
    issues: i64,
    last_change: Timestamp,
}

/// What the issues of one project add up to.
#[derive(Default)]
struct Tally {
    open: usize,
    done: usize,
    last_activity: Option<Timestamp>,
}

/// A project as project lists show it: with the viewer's role and who is in it.
#[derive(Serialize)]
pub struct ProjectSummary {
    #[serde(flatten)]
    project: Project,
    role: Option<Role>,
    members: Vec<String>,
    /// Issues still new or in progress.
    open_issues: usize,
    /// Issues resolved or closed.
    done_issues: usize,
    /// When any issue of the project last changed.
    last_activity: Option<Timestamp>,
}

impl ProjectSummary {
    pub fn last_activity(&self) -> Option<Timestamp> {
        self.last_activity
    }

    pub async fn list(projects: Vec<Project>, viewer: &User) -> laravel::Result<Vec<Self>> {
        let ids: Vec<i64> = projects.iter().map(|project| project.id).collect();

        let rows: Vec<StatusTally> = db::table("issues")
            .select((
                "project_id",
                "status",
                col("*").count().alias("issues"),
                col("updated_at").max().alias("last_change"),
            ))
            .filter(col("project_id").is_in(ids.clone()))
            .group_by(["project_id", "status"])
            .get()
            .await?;
        let mut tallies: HashMap<i64, Tally> = HashMap::new();
        for row in rows {
            let tally = tallies.entry(row.project_id).or_default();
            let issues = usize::try_from(row.issues).unwrap_or_default();
            match row.status {
                Status::New | Status::InProgress => tally.open += issues,
                Status::Resolved | Status::Closed => tally.done += issues,
            }
            tally.last_activity = tally.last_activity.max(Some(row.last_change));
        }

        let mut members: HashMap<i64, Vec<ProjectMember>> = HashMap::new();
        for member in ProjectMember::query()
            .filter(ProjectMember::project_id.is_in(ids))
            .with(ProjectMember::user)
            .get()
            .await?
        {
            members.entry(member.project_id).or_default().push(member);
        }

        Ok(projects
            .into_iter()
            .map(|project| {
                let mut members = members.remove(&project.id).unwrap_or_default();
                members.sort_by_key(|member| std::cmp::Reverse(member.role));
                let tally = tallies.remove(&project.id).unwrap_or_default();

                Self {
                    role: members
                        .iter()
                        .find(|member| member.user_id == viewer.id)
                        .map(|member| member.role),
                    members: members.iter().map(|member| member.user.name.clone()).collect(),
                    open_issues: tally.open,
                    done_issues: tally.done,
                    last_activity: tally.last_activity,
                    project,
                }
            })
            .collect())
    }
}
