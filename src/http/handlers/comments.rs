use laravel::http::UploadedFile;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::storage;

use crate::http::handlers::issues;
use crate::http::toast::Toast;
use crate::models::{Attachment, Comment, CommentPolicy, Issue, NotificationKind, Project, User};
use crate::notifications::IssueUpdate;
use crate::plugins::wasm::IssueEvent;

#[laravel::input(fills = Comment)]
#[validate(authorize(CommentPolicy::create, route("issue")))]
pub struct StoreComment {
    #[validate(required, max_length(5000))]
    body: String,
    #[fill(skip)]
    #[serde(default)]
    #[validate(max_items(5), max_kilobytes(10240))]
    attachments: Vec<UploadedFile>,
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
    let uploads = Attachment::check(form.attachments.clone()).await?;

    let comment = create!(Comment {
        issue_id: issue.id,
        user_id: Some(user.id),
        ..&form
    })
    .await?;
    let files = uploads.len();
    Attachment::store_all(uploads, &issue, Some(comment.id), &user).await?;
    let toast = Toast::success("Comment posted");
    if files > 0 {
        toast
            .description("With :count attached files.")
            .with("count", files)
            .flash()?;
    } else {
        toast.flash()?;
    }

    // People mentioned hear that first; everyone else already in the conversation hears about the reply,
    // along with the reporter and assignee.
    let mentioned = IssueUpdate::mentions(&project, &issue, &user, Some(comment.id), None, &comment.body).await?;
    let commenters = Comment::query()
        .filter(Comment::issue_id.eq(issue.id))
        .pluck(Comment::user_id)
        .await?;
    IssueUpdate::new(&project, &issue, &user, NotificationKind::Commented)?
        .in_comment(Some(comment.id))
        .queue_for(
            [Some(issue.reporter_id), issue.assignee_id]
                .into_iter()
                .chain(commenters)
                .filter(|id| id.is_none_or(|id| !mentioned.contains(&id))),
        )
        .await?;
    IssueEvent::new(&project, &issue, &user)
        .await?
        .with_comment(&comment)
        .announce("issue.commented")
        .await?;

    Ok(redirect!(issues::show, &project, &issue))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    project: Project,
    issue: Issue,
    mut comment: Comment,
    Valid(form): Valid<UpdateComment>,
) -> laravel::Result<Redirect> {
    let before = comment.body.clone();
    update!(comment { ..form }).await?;
    IssueUpdate::mentions(&project, &issue, &user, Some(comment.id), Some(&before), &comment.body).await?;

    Toast::success("Comment updated").flash()?;

    Ok(redirect!(issues::show, &project, &issue))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    issue: Issue,
    comment: Comment,
) -> laravel::Result<Redirect> {
    user.authorize(CommentPolicy::delete, &comment).await?;

    let paths = Attachment::query()
        .filter(Attachment::comment_id.eq(comment.id))
        .pluck(Attachment::path)
        .await?;
    comment.delete().await?;
    for path in paths {
        storage::delete(&path).await?;
    }

    Toast::info("Comment deleted").flash()?;

    Ok(redirect!(issues::show, &project, &issue))
}
