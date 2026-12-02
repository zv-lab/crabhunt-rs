use std::collections::HashMap;

use serde::Serialize;

use crate::models::{Project, ProjectMember, Role, User};

/// A project as project lists show it: with the viewer's role and who is in it.
#[derive(Serialize)]
pub struct ProjectSummary {
    #[serde(flatten)]
    project: Project,
    role: Option<Role>,
    members: Vec<String>,
}

impl ProjectSummary {
    pub async fn list(projects: Vec<Project>, viewer: &User) -> laravel::Result<Vec<Self>> {
        let ids: Vec<i64> = projects.iter().map(|project| project.id).collect();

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

                Self {
                    role: members
                        .iter()
                        .find(|member| member.user_id == viewer.id)
                        .map(|member| member.role),
                    members: members.iter().map(|member| member.user.name.clone()).collect(),
                    project,
                }
            })
            .collect())
    }
}
