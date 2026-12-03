use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::toast::Toast;
use crate::models::{Commit, Issue, IssueCommit, IssuePolicy, Project, Repository, User, issue_number};
use crate::plugins::source_control::ensure_on;

#[laravel::input]
#[validate(authenticated)]
pub struct IssueLinkForm {
    /// The issue, as `CRAB-12`, `#12` or `12`.
    #[validate(required, max_length(40))]
    issue: String,
}

/// Links a commit to an issue its message doesn't mention.
pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    _repository: Repository,
    commit: Commit,
    Valid(form): Valid<IssueLinkForm>,
) -> laravel::Result<Redirect> {
    ensure_on().await?;

    let typed = form.issue.trim();
    let number = issue_number(typed, &project.key).or_else(|| typed.trim_start_matches('#').parse().ok());
    let issue = match number {
        Some(number) => {
            Issue::query()
                .filter(Issue::project_id.eq(project.id) & Issue::number.eq(number))
                .first()
                .await?
        }
        None => None,
    };
    let Some(issue) = issue else {
        invalid!(issue => "There is no such issue in this project.");
    };
    user.authorize(IssuePolicy::update, &issue).await?;

    if IssueCommit::query()
        .filter(IssueCommit::issue_id.eq(issue.id) & IssueCommit::commit_id.eq(commit.id))
        .exists()
        .await?
    {
        invalid!(issue => "The commit is linked to that issue already.");
    }

    create!(IssueCommit {
        issue_id: issue.id,
        commit_id: commit.id,
        closes: false,
        user_id: Some(user.id),
    })
    .await?;
    Toast::success("Commit linked").flash()?;

    Ok(Redirect::back())
}

/// Takes a commit off an issue, however it was linked.
pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    _project: Project,
    _repository: Repository,
    _commit: Commit,
    issue_commit: IssueCommit,
) -> laravel::Result<Redirect> {
    ensure_on().await?;
    let issue = Issue::find_or_fail(issue_commit.issue_id).await?;
    user.authorize(IssuePolicy::update, &issue).await?;

    issue_commit.delete().await?;
    Toast::success("Commit unlinked").flash()?;

    Ok(Redirect::back())
}
