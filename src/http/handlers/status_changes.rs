use laravel::db;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::toast::Toast;
use crate::models::{Issue, NotificationKind, Project, ProjectPolicy, Status, StatusChange, User};
use crate::notifications::IssueUpdate;
use crate::plugins::wasm::IssueEvent;

#[laravel::input]
#[validate(authenticated)]
pub struct MoveIssue {
    status: Status,
    #[validate(max_length(2000))]
    note: Option<String>,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    issue: Issue,
    Valid(form): Valid<MoveIssue>,
) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let note = form
        .note
        .map(|note| note.trim().to_string())
        .filter(|note| !note.is_empty());

    db::transaction(async |_| {
        // Locked so two people moving the issue at once can't both start from the same status.
        let mut issue = Issue::query()
            .filter(Issue::id.eq(issue.id))
            .lock_for_update()
            .first_or_fail()
            .await?;
        let from = issue.status;

        if !from.next().contains(&form.status) {
            invalid!(status => "The issue can't move to that status from where it is now.");
        }
        if !issue.can_move_to(&user, form.status).await? {
            return Err(laravel::abort(403));
        }
        if from.reopens(form.status) && note.is_none() {
            invalid!(note => "Explain why the issue is being reopened.");
        }

        record_move(&project, &mut issue, &user, form.status, note).await
    })
    .await?;
    Toast::success("Moved to :status")
        .description(":issue · :title")
        .term("status", form.status.label())
        .with("issue", format!("{}-{}", project.key, issue.number))
        .with("title", &issue.title)
        .flash()?;

    // Back to wherever the move was made: the issue itself, or the board.
    Ok(Redirect::back())
}

/// Moves an issue the caller has checked and locked: saves the new status with its place in the
/// history, then lets the people on the issue and the plugins know. Call it inside a transaction,
/// so nobody hears about a move that rolls back.
pub(crate) async fn record_move(
    project: &Project,
    issue: &mut Issue,
    user: &User,
    to: Status,
    note: Option<String>,
) -> laravel::Result<()> {
    let from = issue.status;

    update!(issue { status: to }).await?;
    create!(StatusChange {
        issue_id: issue.id,
        user_id: Some(user.id),
        from_status: from,
        to_status: to,
        note,
    })
    .await?;

    IssueUpdate::new(project, issue, user, NotificationKind::Moved)?
        .moved_to(to)
        .queue_for([Some(issue.reporter_id), issue.assignee_id])
        .await?;
    IssueEvent::new(project, issue, user)
        .await?
        .moved_from(from)
        .announce("issue.moved")
        .await
}
