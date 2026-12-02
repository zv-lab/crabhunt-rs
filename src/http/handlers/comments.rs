use laravel::model::{create, update};
use laravel::prelude::*;

use crate::http::handlers::issues;
use crate::models::{Comment, CommentPolicy, Issue, Project, User};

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
