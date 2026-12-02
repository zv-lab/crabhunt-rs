use laravel::db;
use laravel::model::update;
use laravel::prelude::*;

use crate::http::handlers::issues;
use crate::http::toast::Toast;
use crate::models::{Issue, IssuePolicy, Project, User};

#[laravel::input]
#[validate(authorize(IssuePolicy::update, route("issue")))]
pub struct NewAssignee {
    assignee_id: Option<i64>,
}

/// Hands the issue to someone else, or to nobody, without opening the whole edit form.
pub async fn update(
    Authenticated(user): Authenticated<User>,
    project: Project,
    mut issue: Issue,
    Valid(form): Valid<NewAssignee>,
) -> laravel::Result<Redirect> {
    issues::ensure_assignable(&project, form.assignee_id).await?;

    let before = issue.clone();
    db::transaction(async |_| {
        update!(issue {
            assignee_id: form.assignee_id
        })
        .await?;
        issues::record_changes(&before, &issue, &user).await
    })
    .await?;
    issues::tell_new_assignee(&project, &before, &issue, &user).await?;

    let toast = match form.assignee_id {
        Some(_) => Toast::success("Assignee changed"),
        None => Toast::info("Assignee removed"),
    };
    toast
        .description(":issue · :title")
        .with("issue", format!("{}-{}", project.key, issue.number))
        .with("title", &issue.title)
        .flash()?;

    Ok(redirect!(issues::show, &project, &issue))
}
