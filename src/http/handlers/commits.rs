use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Commit, CommitFile, IssueCommit, Project, ProjectMember, ProjectPolicy, Repository, Role, User};
use crate::plugins::source_control::ensure_on;

/// One commit: its message, the files it changed and the issues it is linked to.
pub async fn show(
    Authenticated(user): Authenticated<User>,
    project: Project,
    repository: Repository,
    commit: Commit,
) -> laravel::Result<Page> {
    ensure_on().await?;
    user.authorize(ProjectPolicy::view, &project).await?;

    let files = CommitFile::query()
        .filter(CommitFile::commit_id.eq(commit.id))
        .order_by(CommitFile::path.asc())
        .get()
        .await?;
    let links = IssueCommit::query()
        .filter(IssueCommit::commit_id.eq(commit.id))
        .with(IssueCommit::issue)
        .order_by(IssueCommit::id.asc())
        .get()
        .await?;
    let mut issues = Vec::new();
    for link in &links {
        let linked_by = match link.user_id {
            Some(id) => User::find(id).await?.map(|user| user.name),
            None => None,
        };
        issues.push(json!({
            "link": link.id,
            "number": link.issue.number,
            "title": link.issue.title,
            "status": link.issue.status,
            "closes": link.closes,
            "manual": link.user_id.is_some(),
            "linked_by": linked_by,
        }));
    }

    let author = match commit.user_id {
        Some(id) => User::find(id).await?.map(|user| user.name),
        None => None,
    };
    let shown = json!({
        "sha": commit.sha,
        "short_sha": commit.short_sha(),
        "message": commit.message,
        "author_name": commit.author_name,
        "author": author,
        "branch": commit.branch,
        "committed_at": commit.committed_at,
        "url": commit.url,
    });

    Ok(inertia::render(
        "Commits/Show",
        props! {
            commit => shown,
            files,
            issues,
            // Reporters and up link commits; each link is checked against the issue on its own.
            can_link => ProjectMember::role_in(project.id, user.id).await? >= Some(Role::Reporter),
            manages => user.can(ProjectPolicy::update, &project).await?,
            repository,
            project,
        },
    ))
}
