use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;
use serde_json::json;

use crate::http::handlers::projects;
use crate::models::{
    Category, Issue, IssuePolicy, Priority, Project, ProjectMember, ProjectPolicy, Role, Severity, StatusChange, User,
};

#[laravel::input(fills = Issue)]
#[validate(authorize(IssuePolicy::create, route("project")))]
pub struct StoreIssue {
    #[validate(required, max_length(255))]
    title: String,
    description: Option<String>,
    category: Category,
    priority: Priority,
    severity: Severity,
    assignee_id: Option<i64>,
}

#[laravel::input(fills = Issue)]
#[validate(authorize(IssuePolicy::update, route("issue")))]
pub struct UpdateIssue {
    #[validate(required, max_length(255))]
    title: String,
    description: Option<String>,
    category: Category,
    priority: Priority,
    severity: Severity,
    assignee_id: Option<i64>,
}

/// Someone an issue can be assigned to.
#[derive(Serialize)]
struct Assignee {
    id: i64,
    name: String,
}

pub async fn create(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    user.authorize(IssuePolicy::create, &project).await?;

    Ok(inertia::render(
        "Issues/Create",
        props! { project, assignees => assignees(&project).await? },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Valid(form): Valid<StoreIssue>,
) -> laravel::Result<Redirect> {
    ensure_assignable(&project, form.assignee_id).await?;

    let issue = db::transaction(async |_| {
        // Locking the project hands out each number once, even when two issues are reported at the same moment.
        let mut locked = Project::query()
            .filter(Project::id.eq(project.id))
            .lock_for_update()
            .first_or_fail()
            .await?;
        update!(locked { last_issue_number += 1 }).await?;

        create!(Issue {
            project_id: project.id,
            number: locked.last_issue_number,
            reporter_id: user.id,
            ..form
        })
        .await
    })
    .await?;

    Ok(redirect!(show, &project, &issue))
}

pub async fn show(Authenticated(user): Authenticated<User>, project: Project, issue: Issue) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let issue = Issue::query()
        .filter(Issue::id.eq(issue.id))
        .with((Issue::reporter, Issue::assignee))
        .first_or_fail()
        .await?;

    let can = json!({
        "update": user.can(IssuePolicy::update, &issue).await?,
        "delete": user.can(IssuePolicy::delete, &issue).await?,
    });

    let history: Vec<_> = StatusChange::query()
        .filter(StatusChange::issue_id.eq(issue.id))
        .with(StatusChange::user)
        .order_by(StatusChange::id)
        .get()
        .await?
        .into_iter()
        .map(|change| {
            json!({
                "id": change.id,
                "user": change.user.as_ref().map(|user| &user.name),
                "from": change.from_status,
                "to": change.to_status,
                "note": change.note,
                "created_at": change.created_at,
            })
        })
        .collect();

    Ok(inertia::render(
        "Issues/Show",
        props! {
            issue => json!({
                "number": issue.number,
                "reference": format!("{}-{}", project.key, issue.number),
                "title": issue.title,
                "description": issue.description,
                "category": issue.category,
                "priority": issue.priority,
                "severity": issue.severity,
                "status": issue.status,
                "reporter": issue.reporter.name,
                "assignee": issue.assignee.as_ref().map(|assignee| &assignee.name),
                "created_at": issue.created_at,
                "updated_at": issue.updated_at,
            }),
            moves => issue.moves_for(&user).await?,
            history,
            project,
            can,
        },
    ))
}

pub async fn edit(Authenticated(user): Authenticated<User>, project: Project, issue: Issue) -> laravel::Result<Page> {
    user.authorize(IssuePolicy::update, &issue).await?;

    Ok(inertia::render(
        "Issues/Edit",
        props! { assignees => assignees(&project).await?, project, issue },
    ))
}

pub async fn update(project: Project, mut issue: Issue, Valid(form): Valid<UpdateIssue>) -> laravel::Result<Redirect> {
    ensure_assignable(&project, form.assignee_id).await?;

    update!(issue { ..form }).await?;

    Ok(redirect!(show, &project, &issue))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    issue: Issue,
) -> laravel::Result<Redirect> {
    user.authorize(IssuePolicy::delete, &issue).await?;

    issue.delete().await?;

    Ok(redirect!(projects::show, &project))
}

/// The members who work on issues: developers and managers.
async fn assignees(project: &Project) -> laravel::Result<Vec<Assignee>> {
    let mut assignees: Vec<Assignee> = ProjectMember::query()
        .filter(ProjectMember::project_id.eq(project.id) & ProjectMember::role.is_in([Role::Developer, Role::Manager]))
        .with(ProjectMember::user)
        .get()
        .await?
        .into_iter()
        .map(|member| Assignee {
            id: member.user_id,
            name: member.user.name.clone(),
        })
        .collect();
    assignees.sort_by(|a, b| a.name.cmp(&b.name));

    Ok(assignees)
}

async fn ensure_assignable(project: &Project, assignee: Option<i64>) -> laravel::Result<()> {
    let Some(assignee) = assignee else {
        return Ok(());
    };

    if ProjectMember::role_in(project.id, assignee).await? < Some(Role::Developer) {
        invalid!(assignee_id => "Only developers and managers of this project can be assigned.");
    }

    Ok(())
}
