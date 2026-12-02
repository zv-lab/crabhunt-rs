use laravel::time::Timestamp;
use serde::Serialize;

use crate::models::{Category, Issue, Priority, Project, Severity, Status};

/// An issue as issue lists show it, with its `CRAB-12` reference and the assignee's name.
#[derive(Serialize)]
pub struct IssueSummary {
    number: i32,
    reference: String,
    title: String,
    category: Category,
    priority: Priority,
    severity: Severity,
    status: Status,
    assignee: Option<String>,
    updated_at: Timestamp,
}

impl IssueSummary {
    /// Expects the issue's project and assignee to be loaded, for lists that span projects.
    pub fn with_project(issue: Issue) -> Self {
        let project = (*issue.project).clone();

        Self::new(&project, issue)
    }

    /// Expects the issue's assignee to be loaded.
    pub fn new(project: &Project, issue: Issue) -> Self {
        Self {
            reference: format!("{}-{}", project.key, issue.number),
            assignee: issue.assignee.as_ref().map(|user| user.name.clone()),
            number: issue.number,
            title: issue.title,
            category: issue.category,
            priority: issue.priority,
            severity: issue.severity,
            status: issue.status,
            updated_at: issue.updated_at,
        }
    }
}
