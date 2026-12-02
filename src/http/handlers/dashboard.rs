use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::http::resources::{IssueSummary, ProjectSummary};
use crate::models::{Issue, Project, ProjectMember, Status, User};

/// How many issues each dashboard list shows before the counts take over.
const SHOWN: usize = 8;

#[laravel::auth::page(home)]
pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let joined = ProjectMember::query()
        .filter(ProjectMember::user_id.eq(user.id))
        .pluck(ProjectMember::project_id)
        .await?;

    // Work waiting on the user, most pressing first. Priorities are stored as text, so they're ordered here.
    let mut assigned = Issue::query()
        .filter(
            Issue::assignee_id.eq(user.id)
                & Issue::project_id.is_in(joined.clone())
                & Issue::status.is_in([Status::New, Status::InProgress]),
        )
        .with((Issue::project, Issue::assignee))
        .get()
        .await?;
    assigned.sort_by(|a, b| b.priority.cmp(&a.priority).then(b.updated_at.cmp(&a.updated_at)));
    let assigned_total = assigned.len();

    let mut reported = Issue::query()
        .filter(
            Issue::reporter_id.eq(user.id) & Issue::project_id.is_in(joined.clone()) & Issue::status.ne(Status::Closed),
        )
        .with((Issue::project, Issue::assignee))
        .order_by(Issue::updated_at.desc())
        .get()
        .await?;
    // Fixes waiting for the reporter's check come first; the sort is stable, so each group stays newest first.
    reported.sort_by_key(|issue| issue.status != Status::Resolved);
    let reported_total = reported.len();
    let to_confirm = reported.iter().filter(|issue| issue.status == Status::Resolved).count();

    let projects = Project::query()
        .filter(Project::id.is_in(joined))
        .order_by(Project::updated_at.desc())
        .get()
        .await?;
    let mut projects = ProjectSummary::list(projects, &user).await?;
    projects.sort_by_key(|project| std::cmp::Reverse(project.last_activity()));

    let summarize = |issues: Vec<Issue>| -> Vec<IssueSummary> {
        issues.into_iter().take(SHOWN).map(IssueSummary::with_project).collect()
    };

    Ok(inertia::render(
        "Dashboard",
        props! {
            stats => json!({
                "assigned": assigned_total,
                "reported": reported_total,
                "toConfirm": to_confirm,
                "projects": projects.len(),
            }),
            assigned => summarize(assigned),
            reported => summarize(reported),
            projects,
        },
    ))
}
