use hmac::{Hmac, KeyInit, Mac};
use laravel::db;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::Deserialize;
use serde_json::json;
use sha2::Sha256;
use subtle::ConstantTimeEq;

use crate::http::handlers::status_changes::record_move;
use crate::models::{Commit, Issue, IssueCommit, Project, Reference, Status, User, references};

/// The part of a push webhook every common source host sends alike.
#[derive(Deserialize)]
struct Push {
    #[serde(rename = "ref", default)]
    reference: String,
    #[serde(default)]
    commits: Vec<PushedCommit>,
    /// Who pushed, as GitHub, Gitea and Forgejo signed them in.
    #[serde(default)]
    pusher: Option<Pusher>,
    /// Who pushed, as GitLab signed them in.
    #[serde(default)]
    user_email: Option<String>,
}

#[derive(Deserialize)]
struct Pusher {
    #[serde(default)]
    email: Option<String>,
}

impl Push {
    /// The pusher's email as the host vouches for it. Unlike a commit's author, which anyone with
    /// push access may write, this is the account that actually pushed.
    fn pusher_email(&self) -> Option<&str> {
        self.pusher
            .as_ref()
            .and_then(|pusher| pusher.email.as_deref())
            .or(self.user_email.as_deref())
    }
}

#[derive(Deserialize)]
struct PushedCommit {
    id: String,
    message: String,
    #[serde(default)]
    url: Option<String>,
    #[serde(default)]
    timestamp: Option<String>,
    author: Author,
}

#[derive(Deserialize)]
struct Author {
    name: String,
    #[serde(default)]
    email: Option<String>,
}

/// Receives a push from the project's repository: links each new commit to the issues its message
/// mentions, and resolves the ones it says it fixes when whoever pushed may do that.
pub async fn store(mut project: Project, request: Request) -> laravel::Result<Json<serde_json::Value>> {
    // A project that isn't connected looks the same as one that doesn't exist.
    let secret = project.webhook_secret.clone().or_abort(404)?;
    let body = request.content().map(|body| body.to_vec()).unwrap_or_default();
    if !signed(&request, &body, &secret) {
        return Err(laravel::abort(401));
    }

    let push: Push = serde_json::from_slice(&body).map_err(|_| laravel::abort(400))?;
    let branch = push.reference.strip_prefix("refs/heads/");
    let pusher = member_by_email(&project, push.pusher_email()).await?;

    let mut linked = 0;
    let mut resolved = Vec::new();
    for pushed in &push.commits {
        let mentions = references(&pushed.message, &project.key);
        if mentions.is_empty() {
            continue;
        }

        // A commit seen before, such as one merged into another branch, has had its say already.
        if Commit::query()
            .filter(Commit::project_id.eq(project.id) & Commit::sha.eq(&pushed.id))
            .exists()
            .await?
        {
            continue;
        }

        let (issues, fixed) =
            db::transaction(async |_| link(&project, pushed, branch, &mentions, pusher.as_ref()).await).await?;
        linked += issues;
        resolved.extend(fixed.into_iter().map(|number| format!("{}-{number}", project.key)));
    }

    update!(project {
        last_push_at: Some(laravel::now().timestamp())
    })
    .await?;

    Ok(Json(json!({ "linked": linked, "resolved": resolved })))
}

/// Saves a commit with its links to the issues it mentions that exist, and returns how many it
/// linked and the numbers of the ones it resolved.
async fn link(
    project: &Project,
    pushed: &PushedCommit,
    branch: Option<&str>,
    mentions: &[Reference],
    pusher: Option<&User>,
) -> laravel::Result<(usize, Vec<i32>)> {
    let mut issues = Vec::new();
    for mention in mentions {
        let issue = Issue::query()
            .filter(Issue::project_id.eq(project.id) & Issue::number.eq(mention.number))
            .lock_for_update()
            .first()
            .await?;
        issues.extend(issue.map(|issue| (issue, mention.closes)));
    }
    if issues.is_empty() {
        return Ok((0, Vec::new()));
    }

    let commit = create!(Commit {
        project_id: project.id,
        sha: &pushed.id,
        message: pushed.message.trim(),
        author_name: &pushed.author.name,
        author_email: pushed.author.email.as_deref(),
        url: pushed.url.as_deref(),
        branch,
        committed_at: pushed
            .timestamp
            .as_deref()
            .and_then(|timestamp| timestamp.parse::<Timestamp>().ok())
            .unwrap_or_else(|| laravel::now().timestamp()),
    })
    .await?;

    let linked = issues.len();
    let mut resolved = Vec::new();
    for (mut issue, closes) in issues {
        create!(IssueCommit {
            issue_id: issue.id,
            commit_id: commit.id,
            closes,
        })
        .await?;

        // Only a pusher who could resolve the issue by hand resolves it from a commit.
        if let Some(pusher) = pusher
            && closes
            && issue.status.next().contains(&Status::Resolved)
            && issue.can_move_to(pusher, Status::Resolved).await?
        {
            record_move(project, &mut issue, pusher, Status::Resolved, None).await?;
            resolved.push(issue.number);
        }
    }

    Ok((linked, resolved))
}

/// The project member who signs their commits with `email`, if any.
async fn member_by_email(project: &Project, email: Option<&str>) -> laravel::Result<Option<User>> {
    let Some(email) = email.map(str::trim).filter(|email| !email.is_empty()) else {
        return Ok(None);
    };
    let Some(user) = User::query()
        .filter(User::email.eq(email.to_lowercase()))
        .first()
        .await?
    else {
        return Ok(None);
    };

    Ok(project.role_of(&user).await?.is_some().then_some(user))
}

/// Whether the request carries the project's secret the way its host sends it: GitHub, Gitea and
/// Forgejo sign the body with it, GitLab sends it as it is.
fn signed(request: &Request, body: &[u8], secret: &str) -> bool {
    let signature = request
        .header("x-hub-signature-256")
        .and_then(|signature| signature.strip_prefix("sha256="))
        .or_else(|| request.header("x-gitea-signature"))
        .or_else(|| request.header("x-forgejo-signature"));
    if let Some(signature) = signature {
        let Ok(signature) = hex::decode(signature.trim()) else {
            return false;
        };
        let mut mac = Hmac::<Sha256>::new_from_slice(secret.as_bytes()).expect("HMAC accepts keys of any length");
        mac.update(body);

        return mac.verify_slice(&signature).is_ok();
    }

    request
        .header("x-gitlab-token")
        .is_some_and(|token| bool::from(token.as_bytes().ct_eq(secret.as_bytes())))
}
