use laravel::model::{create, update};
use laravel::prelude::*;

use crate::http::handlers::issues;
use crate::models::{Comment, CommentPolicy, Issue, NotificationKind, Project, User};
use crate::notifications::IssueUpdate;

#[laravel::input(fills = Comment)]
#[validate(authorize(CommentPolicy::create, route("issue")))]
pub struct StoreComment {
    #[validate(required, max_length(5000))]
    body: String,
}

#[laravel::input(fills = Comment)]
#[validate(authorize(CommentPolicy::update, route("comment")))]
pub struct UpdateComment {
    #[validate(required, max_length(5000))]
    body: String,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    issue: Issue,
    Valid(form): Valid<StoreComment>,
) -> laravel::Result<Redirect> {
    create!(Comment {
        issue_id: issue.id,
        user_id: Some(user.id),
        ..form
    })
    .await?;

    // Everyone already in the conversation hears about the reply, along with the reporter and assignee.
    let commenters = Comment::query()
        .filter(Comment::issue_id.eq(issue.id))
        .pluck(Comment::user_id)
        .await?;
    IssueUpdate::new(&issue, &user, NotificationKind::Commented)
        .queue_for(
            [Some(issue.reporter_id), issue.assignee_id]
                .into_iter()
                .chain(commenters),
        )
        .await?;

    Ok(redirect!(issues::show, &project, &issue))
}

pub async fn update(
    project: Project,
    issue: Issue,
    mut comment: Comment,
    Valid(form): Valid<UpdateComment>,
) -> laravel::Result<Redirect> {
    update!(comment { ..form }).await?;

    Ok(redirect!(issues::show, &project, &issue))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    issue: Issue,
    comment: Comment,
) -> laravel::Result<Redirect> {
    user.authorize(CommentPolicy::delete, &comment).await?;

    comment.delete().await?;

    Ok(redirect!(issues::show, &project, &issue))
}
