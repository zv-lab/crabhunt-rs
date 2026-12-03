use app::http::handlers::pushes;
use app::models::{Commit, Issue, IssueCommit, Project, ProjectMember, Reference, Role, Status, User, references};
use hmac::{Hmac, KeyInit, Mac};
use laravel::model::{create, update};
use laravel::testing::prelude::*;
use sha2::Sha256;

const SECRET: &str = "a-shared-secret";
const PUSHES: &str = "/api/projects/CRAB/pushes";

fn closes(number: i32) -> Reference {
    Reference { number, closes: true }
}

fn mentions(number: i32) -> Reference {
    Reference { number, closes: false }
}

#[test]
fn messages_mention_issues_by_key_and_number() {
    assert_eq!(references("Tidy the login form (CRAB-12)", "CRAB"), [mentions(12)]);
    assert_eq!(references("crab-3: lower-case keys count too", "CRAB"), [mentions(3)]);
    assert_eq!(
        references("Fixes CRAB-1, CRAB-2 and CRAB-3; see CRAB-4", "CRAB"),
        [closes(1), closes(2), closes(3), mentions(4)]
    );
    assert_eq!(
        references("Resolved: CRAB-7\n\nAlso touches CRAB-7.", "CRAB"),
        [closes(7)]
    );
}

#[test]
fn other_projects_and_lookalikes_are_not_mentions() {
    assert!(references("Port LRF-12 over", "CRAB").is_empty());
    assert!(references("CRAB-12a, CRAB-, CRAB-0 and SUPERCRAB-5", "CRAB").is_empty());
    assert!(references("Fix the crash", "CRAB").is_empty());
}

fn signature(body: &str) -> String {
    let mut mac = Hmac::<Sha256>::new_from_slice(SECRET.as_bytes()).unwrap();
    mac.update(body.as_bytes());

    format!("sha256={}", hex::encode(mac.finalize().into_bytes()))
}

/// A push whose commit claims Dana wrote it, pushed by the account with `pusher`.
fn push(sha: &str, message: &str, pusher: &str) -> String {
    json!({
        "ref": "refs/heads/main",
        "pusher": { "name": "someone", "email": pusher },
        "commits": [{
            "id": sha,
            "message": message,
            "url": format!("https://example.com/crab/commit/{sha}"),
            "timestamp": "2026-12-03T10:00:00+07:00",
            "author": { "name": "Dana Developer", "email": "dana@example.com" },
        }],
    })
    .to_string()
}

async fn connected() -> laravel::Result<(Project, User)> {
    let mut project = create!(Project::factory() { key: "CRAB" }).await?;
    update!(project {
        webhook_secret: Some(SECRET)
    })
    .await?;
    let developer = create!(User::factory() { email: "dana@example.com" }).await?;
    create!(ProjectMember {
        project_id: project.id,
        user_id: developer.id,
        role: Role::Developer,
    })
    .await?;

    Ok((project, developer))
}

async fn issue(project: &Project, reporter: &User, number: i32, status: Status) -> laravel::Result<Issue> {
    create!(Issue::factory() {
        project_id: project.id,
        reporter_id: reporter.id,
        number,
        status,
    })
    .await
}

#[laravel::test]
async fn a_commit_that_fixes_an_issue_links_and_resolves_it(app: Application) -> laravel::Result<()> {
    let (project, developer) = connected().await?;
    let fixed = issue(&project, &developer, 1, Status::InProgress).await?;
    let mentioned = issue(&project, &developer, 2, Status::New).await?;
    let body = push("a1b2c3d4e5f6", "Fixes CRAB-1, see CRAB-2", "dana@example.com");

    app.post(PUSHES)
        .header("content-type", "application/json")
        .header("x-hub-signature-256", signature(&body))
        .body(body)
        .await
        .assert_ok()
        .assert_json(json!({ "linked": 2, "resolved": ["CRAB-1"] }));

    assert_eq!(Issue::find_or_fail(fixed.id).await?.status, Status::Resolved);
    assert_eq!(Issue::find_or_fail(mentioned.id).await?.status, Status::New);
    assert!(Project::find_or_fail(project.id).await?.last_push_at.is_some());

    app.get("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("activity.0.type", "commit")
        .equals("activity.0.short_sha", "a1b2c3d")
        .equals("activity.0.user", "Dana Developer")
        .equals("activity.0.branch", "main")
        .equals("activity.0.closes", true)
        .equals("activity.1.type", "status")
        .equals("activity.1.to", "resolved");

    Ok(())
}

#[laravel::test]
async fn only_pushers_who_may_resolve_the_issue_resolve_it_from_a_commit(app: Application) -> laravel::Result<()> {
    let (project, developer) = connected().await?;
    let viewer = create!(User::factory() { email: "vic@example.com" }).await?;
    create!(ProjectMember {
        project_id: project.id,
        user_id: viewer.id,
        role: Role::Viewer,
    })
    .await?;
    let card = issue(&project, &developer, 1, Status::InProgress).await?;

    // Every commit claims a developer wrote it; what counts is who pushed it.
    for (sha, pusher) in [("1111111", "vic@example.com"), ("2222222", "someone@elsewhere.test")] {
        let body = push(sha, "Fixes CRAB-1", pusher);
        app.post(PUSHES)
            .header("content-type", "application/json")
            .header("x-hub-signature-256", signature(&body))
            .body(body)
            .await
            .assert_ok()
            .assert_json(json!({ "linked": 1, "resolved": [] }));
    }

    assert_eq!(Issue::find_or_fail(card.id).await?.status, Status::InProgress);
    assert_eq!(IssueCommit::query().count().await?, 2);

    Ok(())
}

#[laravel::test]
async fn a_commit_counts_once_however_often_it_is_pushed(app: Application) -> laravel::Result<()> {
    let (project, developer) = connected().await?;
    issue(&project, &developer, 1, Status::New).await?;
    let body = push("abcdef0", "Start on CRAB-1", "dana@example.com");

    for _ in 0..2 {
        app.post(PUSHES)
            .header("content-type", "application/json")
            .header("x-hub-signature-256", signature(&body))
            .body(body.clone())
            .await
            .assert_ok();
    }

    assert_eq!(Commit::query().count().await?, 1);
    assert_eq!(IssueCommit::query().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn gitlab_and_gitea_pushes_are_accepted(app: Application) -> laravel::Result<()> {
    let (project, developer) = connected().await?;
    issue(&project, &developer, 1, Status::New).await?;

    let body = push("3333333", "Mention CRAB-1", "dana@example.com");
    app.post(PUSHES)
        .header("content-type", "application/json")
        .header("x-gitlab-token", SECRET)
        .body(body)
        .await
        .assert_ok()
        .assert_json(json!({ "linked": 1 }));

    let body = push("4444444", "Mention CRAB-1 again", "dana@example.com");
    let signature = signature(&body);
    app.post(PUSHES)
        .header("content-type", "application/json")
        .header("x-gitea-signature", signature.trim_start_matches("sha256="))
        .body(body)
        .await
        .assert_ok()
        .assert_json(json!({ "linked": 1 }));

    Ok(())
}

#[laravel::test]
async fn pushes_without_the_secret_are_turned_away(app: Application) -> laravel::Result<()> {
    let (project, developer) = connected().await?;
    issue(&project, &developer, 1, Status::InProgress).await?;
    let body = push("5555555", "Fixes CRAB-1", "dana@example.com");

    app.post(PUSHES)
        .header("content-type", "application/json")
        .header("x-hub-signature-256", "sha256=00ff")
        .body(body.clone())
        .await
        .assert_unauthorized();
    app.post(PUSHES)
        .header("content-type", "application/json")
        .header("x-gitlab-token", "a-guess")
        .body(body.clone())
        .await
        .assert_unauthorized();
    app.post(PUSHES)
        .header("content-type", "application/json")
        .body(body.clone())
        .await
        .assert_unauthorized();

    // A project that was never connected doesn't say whether it exists.
    create!(Project::factory() { key: "LONE" }).await?;
    app.post("/api/projects/LONE/pushes")
        .header("content-type", "application/json")
        .header("x-hub-signature-256", signature(&body))
        .body(body)
        .await
        .assert_not_found();

    assert_eq!(Commit::query().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn managers_connect_and_disconnect_the_repository(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let manager = User::factory().create().await?;
    let developer = User::factory().create().await?;
    for (user, role) in [(&manager, Role::Manager), (&developer, Role::Developer)] {
        create!(ProjectMember {
            project_id: project.id,
            user_id: user.id,
            role,
        })
        .await?;
    }

    app.post("/projects/CRAB/webhook-secret")
        .acting_as(&developer)
        .await
        .assert_forbidden();

    app.post("/projects/CRAB/webhook-secret")
        .from("/projects/CRAB/edit")
        .acting_as(&manager)
        .await
        .assert_redirect_to("/projects/CRAB/edit");
    let secret = Project::find_or_fail(project.id)
        .await?
        .webhook_secret
        .unwrap()
        .to_string();
    assert_eq!(secret.len(), 40);

    app.get("/projects/CRAB/edit")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .equals("source.url", route!(pushes::store, &project)?)
        .equals("source.secret", secret.as_str())
        .missing("project.webhook_secret");

    app.delete("/projects/CRAB/webhook-secret")
        .from("/projects/CRAB/edit")
        .acting_as(&manager)
        .await
        .assert_redirect_to("/projects/CRAB/edit");
    assert!(Project::find_or_fail(project.id).await?.webhook_secret.is_none());

    Ok(())
}
