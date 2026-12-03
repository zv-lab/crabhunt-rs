use hmac::{Hmac, KeyInit, Mac};
use laravel::db;
use laravel::model::update;
use laravel::prelude::*;
use serde::Deserialize;
use serde_json::json;
use sha2::Sha256;
use subtle::ConstantTimeEq;

use crate::http::handlers::status_changes::record_move;
use crate::models::{Change, IncomingCommit, Project, Repository, Status, User};
use crate::plugins::source_control::{closing_words, ensure_on, resolves};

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
    #[serde(default)]
    added: Vec<String>,
    #[serde(default)]
    modified: Vec<String>,
    #[serde(default)]
    removed: Vec<String>,
}

#[derive(Deserialize)]
struct Author {
    name: String,
    #[serde(default)]
    email: Option<String>,
}

impl PushedCommit {
    fn incoming(&self) -> IncomingCommit {
        let files = [
            (&self.added, Change::Added),
            (&self.modified, Change::Modified),
            (&self.removed, Change::Removed),
        ];

        IncomingCommit {
            sha: self.id.clone(),
            message: self.message.clone(),
            author_name: self.author.name.clone(),
            author_email: self.author.email.clone(),
            url: self.url.clone(),
            committed_at: self.timestamp.as_deref().and_then(|timestamp| timestamp.parse().ok()),
            files: files
                .into_iter()
                .flat_map(|(paths, change)| paths.iter().map(move |path| (path.clone(), change)))
                .collect(),
        }
    }
}

/// Receives a push from a repository: keeps each new commit on a tracked branch, links it to the
/// issues its message mentions, and resolves the ones it says it fixes when whoever pushed may.
pub async fn store(mut repository: Repository, request: Request) -> laravel::Result<Json<serde_json::Value>> {
    let settings = ensure_on().await?;
    // A repository without a secret looks the same as one that doesn't exist.
    let secret = repository.webhook_secret.clone().or_abort(404)?;
    let body = request.content().map(|body| body.to_vec()).unwrap_or_default();
    if !signed(&request, &body, &secret) {
        return Err(laravel::abort(401));
    }

    let push: Push = serde_json::from_slice(&body).map_err(|_| laravel::abort(400))?;
    update!(repository {
        last_push_at: Some(laravel::now().timestamp())
    })
    .await?;

    // Tags and branches the repository doesn't keep are acknowledged and left alone.
    let Some(branch) = push
        .reference
        .strip_prefix("refs/heads/")
        .filter(|branch| repository.tracks(branch))
    else {
        return Ok(Json(json!({ "kept": 0, "linked": 0, "resolved": [] })));
    };

    let project = Project::find_or_fail(repository.project_id).await?;
    let pusher = member_by_email(&project, push.pusher_email()).await?;
    let closing = closing_words(&settings);
    let resolving = resolves(&settings);

    let (mut kept, mut linked, mut resolved) = (0, 0, Vec::new());
    for pushed in &push.commits {
        let outcome = db::transaction(async |_| {
            keep(
                &repository,
                &project,
                branch,
                pushed,
                &closing,
                pusher.as_ref().filter(|_| resolving),
            )
            .await
        })
        .await?;
        if let Some((issues, fixed)) = outcome {
            kept += 1;
            linked += issues;
            resolved.extend(fixed.into_iter().map(|number| format!("{}-{number}", project.key)));
        }
    }

    Ok(Json(json!({ "kept": kept, "linked": linked, "resolved": resolved })))
}

/// Keeps one pushed commit and resolves the issues it fixes that `resolver` may resolve. Returns
/// nothing for a commit kept before, and otherwise how many issues it linked and which it resolved.
async fn keep(
    repository: &Repository,
    project: &Project,
    branch: &str,
    pushed: &PushedCommit,
    closing: &[String],
    resolver: Option<&User>,
) -> laravel::Result<Option<(usize, Vec<i32>)>> {
    let Some(issues) = repository
        .keep(project, Some(branch), pushed.incoming(), closing)
        .await?
    else {
        return Ok(None);
    };

    let linked = issues.len();
    let mut resolved = Vec::new();
    for (mut issue, closes) in issues {
        // Only a pusher who could resolve the issue by hand resolves it from a commit.
        if let Some(resolver) = resolver
            && closes
            && issue.status.next().contains(&Status::Resolved)
            && issue.can_move_to(resolver, Status::Resolved).await?
        {
            record_move(project, &mut issue, resolver, Status::Resolved, None).await?;
            resolved.push(issue.number);
        }
    }

    Ok(Some((linked, resolved)))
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
