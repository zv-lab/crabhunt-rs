use app::http::handlers::pushes;
use app::jobs::ImportCommits;
use app::models::{
    CLOSING_WORDS, Change, Commit, CommitFile, Host, Issue, IssueCommit, Project, ProjectMember, Reference, Repository,
    Role, Status, User, Visibility, references, word_list,
};
use hmac::{Hmac, KeyInit, Mac};
use laravel::http::client;
use laravel::model::{create, update};
use laravel::queue;
use laravel::testing::prelude::*;
use sha2::Sha256;

const SECRET: &str = "a-shared-secret";

fn closes(number: i32) -> Reference {
    Reference { number, closes: true }
}

fn mentions(number: i32) -> Reference {
    Reference { number, closes: false }
}

fn found(message: &str, key: &str) -> Vec<Reference> {
    references(message, key, &word_list(CLOSING_WORDS))
}

#[test]
fn messages_mention_issues_by_key_and_number() {
    assert_eq!(found("Tidy the login form (CRAB-12)", "CRAB"), [mentions(12)]);
    assert_eq!(found("crab-3: lower-case keys count too", "CRAB"), [mentions(3)]);
    assert_eq!(
        found("Fixes CRAB-1, CRAB-2 and CRAB-3; see CRAB-4", "CRAB"),
        [closes(1), closes(2), closes(3), mentions(4)]
    );
    assert_eq!(found("Resolved: CRAB-7\n\nAlso touches CRAB-7.", "CRAB"), [closes(7)]);
    assert_eq!(
        references("Perbaiki CRAB-5, fixes CRAB-6", "CRAB", &word_list("perbaiki, selesai")),
        [closes(5), mentions(6)]
    );
}

#[test]
fn other_projects_and_lookalikes_are_not_mentions() {
    assert!(found("Port LRF-12 over", "CRAB").is_empty());
    assert!(found("CRAB-12a, CRAB-, CRAB-0 and SUPERCRAB-5", "CRAB").is_empty());
    assert!(found("Fix the crash", "CRAB").is_empty());
}

#[laravel::test]
async fn repositories_keep_the_branches_they_name(_app: Application) -> laravel::Result<()> {
    let mut repository = Repository::factory().create().await?;
    let mut tracks = |branches: &str, branch: &str| {
        repository.branches = branches.into();
        repository.tracks(branch)
    };

    assert!(tracks("main", "main"));
    assert!(!tracks("main", "main-old"));
    assert!(tracks("main, release/*", "release/1.2"));
    assert!(!tracks("main, release/*", "feature/x"));
    assert!(tracks("*", "anything"));

    Ok(())
}

#[laravel::test]
async fn hosts_get_their_own_links_and_api(_app: Application) -> laravel::Result<()> {
    let template = Repository::factory().create().await?;
    let repository = |host: Host, url: &str| {
        let mut repository = template.clone();
        repository.host = host;
        repository.url = url.into();
        repository
    };

    let github = repository(Host::Github, "https://github.com/crab/hunt.git");
    assert_eq!(github.commit_url("abc"), "https://github.com/crab/hunt/commit/abc");
    assert_eq!(github.api_url().unwrap(), "https://api.github.com/repos/crab/hunt");

    let gitlab = repository(Host::Gitlab, "https://gitlab.example.com/group/sub/hunt/");
    assert_eq!(
        gitlab.commit_url("abc"),
        "https://gitlab.example.com/group/sub/hunt/-/commit/abc"
    );
    assert_eq!(
        gitlab.api_url().unwrap(),
        "https://gitlab.example.com/api/v4/projects/group%2Fsub%2Fhunt"
    );

    let gitea = repository(Host::Forgejo, "https://codeberg.org/crab/hunt");
    assert_eq!(gitea.api_url().unwrap(), "https://codeberg.org/api/v1/repos/crab/hunt");
    assert!(repository(Host::Github, "https://github.com").api_url().is_none());

    Ok(())
}

async fn turn_on(app: &Application) -> laravel::Result<User> {
    let admin = User::factory().admin().create().await?;
    app.post("/manage/plugins/source_control/installation")
        .acting_as(&admin)
        .await
        .assert_redirect();

    Ok(admin)
}

async fn member(project: &Project, role: Role, email: &str) -> laravel::Result<User> {
    let user = create!(User::factory() { email }).await?;
    create!(ProjectMember {
        project_id: project.id,
        user_id: user.id,
        role,
    })
    .await?;

    Ok(user)
}

/// CRAB with a repository keeping `main` and `release/*`, and Dana, a developer on it.
async fn connected(app: &Application) -> laravel::Result<(Project, Repository, User)> {
    turn_on(app).await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let repository = create!(Repository::factory() {
        project_id: project.id,
        name: "hunt",
        url: "https://github.com/crab/hunt",
        branches: "main, release/*",
        webhook_secret: Some(SECRET),
    })
    .await?;
    let developer = member(&project, Role::Developer, "dana@example.com").await?;

    Ok((project, repository, developer))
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

fn signature(body: &str) -> String {
    let mut mac = Hmac::<Sha256>::new_from_slice(SECRET.as_bytes()).unwrap();
    mac.update(body.as_bytes());

    format!("sha256={}", hex::encode(mac.finalize().into_bytes()))
}

/// A push to `branch` whose commit claims Dana wrote it, pushed by the account with `pusher`.
fn push_to(branch: &str, sha: &str, message: &str, pusher: &str) -> String {
    json!({
        "ref": format!("refs/heads/{branch}"),
        "pusher": { "name": "someone", "email": pusher },
        "commits": [{
            "id": sha,
            "message": message,
            "url": format!("https://github.com/crab/hunt/commit/{sha}"),
            "timestamp": "2026-12-03T10:00:00+07:00",
            "author": { "name": "Dana Developer", "email": "dana@example.com" },
            "added": ["src/login.rs"],
            "modified": ["README.md"],
            "removed": ["src/old.rs"],
        }],
    })
    .to_string()
}

fn push(sha: &str, message: &str, pusher: &str) -> String {
    push_to("main", sha, message, pusher)
}

async fn send(app: &Application, repository: &Repository, body: String) -> laravel::testing::TestResponse {
    app.post(format!("/api/repositories/{}/pushes", repository.id))
        .header("content-type", "application/json")
        .header("x-hub-signature-256", signature(&body))
        .body(body)
        .await
}

#[laravel::test]
async fn repositories_are_out_of_sight_while_the_plugin_is_off(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let repository = create!(Repository::factory() {
        project_id: project.id,
        webhook_secret: Some(SECRET),
    })
    .await?;
    let manager = member(&project, Role::Manager, "mia@example.com").await?;

    send(&app, &repository, push("a1b2c3d", "Fixes CRAB-1", "mia@example.com"))
        .await
        .assert_not_found();
    app.get("/projects/CRAB/repositories")
        .acting_as(&manager)
        .await
        .assert_not_found();
    app.get("/projects/CRAB")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .equals("source_control", false);

    Ok(())
}

#[laravel::test]
async fn a_commit_that_fixes_an_issue_is_kept_linked_and_resolves_it(app: Application) -> laravel::Result<()> {
    let (project, repository, developer) = connected(&app).await?;
    let fixed = issue(&project, &developer, 1, Status::InProgress).await?;
    let mentioned = issue(&project, &developer, 2, Status::New).await?;

    send(
        &app,
        &repository,
        push("a1b2c3d4e5f6", "Fixes CRAB-1, see CRAB-2", "dana@example.com"),
    )
    .await
    .assert_ok()
    .assert_json(json!({ "kept": 1, "linked": 2, "resolved": ["CRAB-1"] }));

    assert_eq!(Issue::find_or_fail(fixed.id).await?.status, Status::Resolved);
    assert_eq!(Issue::find_or_fail(mentioned.id).await?.status, Status::New);
    assert!(Repository::find_or_fail(repository.id).await?.last_push_at.is_some());

    let commit = Commit::query().first().await?.unwrap();
    assert_eq!(commit.user_id, Some(developer.id));
    assert_eq!(commit.branch.as_deref(), Some("main"));
    let files = CommitFile::query()
        .filter(CommitFile::commit_id.eq(commit.id))
        .order_by(CommitFile::path.asc())
        .get()
        .await?;
    assert_eq!(
        files
            .iter()
            .map(|file| (file.path.as_str(), file.change))
            .collect::<Vec<_>>(),
        [
            ("README.md", Change::Modified),
            ("src/login.rs", Change::Added),
            ("src/old.rs", Change::Removed)
        ]
    );

    app.get("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("activity.0.type", "commit")
        .equals("activity.0.short_sha", "a1b2c3d")
        .equals("activity.0.user", "Dana Developer")
        .equals("activity.0.closes", true)
        .equals("activity.0.manual", false)
        .equals(
            "activity.0.href",
            format!("/projects/CRAB/repositories/{}/commits/a1b2c3d4e5f6", repository.id),
        )
        .equals("activity.1.type", "status")
        .equals("activity.1.to", "resolved");

    Ok(())
}

#[laravel::test]
async fn only_tracked_branches_are_kept(app: Application) -> laravel::Result<()> {
    let (_, repository, _) = connected(&app).await?;

    send(
        &app,
        &repository,
        push_to("feature/login", "1111111", "Wip", "dana@example.com"),
    )
    .await
    .assert_ok()
    .assert_json(json!({ "kept": 0 }));
    let tag = json!({ "ref": "refs/tags/v1.0", "commits": [] }).to_string();
    send(&app, &repository, tag)
        .await
        .assert_ok()
        .assert_json(json!({ "kept": 0 }));
    send(
        &app,
        &repository,
        push_to("release/1.0", "2222222", "Ship it", "dana@example.com"),
    )
    .await
    .assert_ok()
    .assert_json(json!({ "kept": 1 }));

    assert_eq!(Commit::query().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn only_pushers_who_may_resolve_the_issue_resolve_it_from_a_commit(app: Application) -> laravel::Result<()> {
    let (project, repository, developer) = connected(&app).await?;
    member(&project, Role::Viewer, "vic@example.com").await?;
    let card = issue(&project, &developer, 1, Status::InProgress).await?;

    // Every commit claims a developer wrote it; what counts is who pushed it.
    for (sha, pusher) in [("1111111", "vic@example.com"), ("2222222", "someone@elsewhere.test")] {
        send(&app, &repository, push(sha, "Fixes CRAB-1", pusher))
            .await
            .assert_ok()
            .assert_json(json!({ "linked": 1, "resolved": [] }));
    }

    assert_eq!(Issue::find_or_fail(card.id).await?.status, Status::InProgress);
    assert_eq!(IssueCommit::query().count().await?, 2);

    Ok(())
}

#[laravel::test]
async fn administrators_choose_the_closing_words_and_whether_fixes_resolve(app: Application) -> laravel::Result<()> {
    let (project, repository, developer) = connected(&app).await?;
    let admin = User::query().filter(User::is_admin.eq(true)).first().await?.unwrap();
    let card = issue(&project, &developer, 1, Status::InProgress).await?;

    app.put("/manage/plugins/source_control/settings")
        .acting_as(&admin)
        .form([("closing_words", "perbaiki"), ("on_fix", "link")])
        .await
        .assert_redirect();

    send(
        &app,
        &repository,
        push("1111111", "Perbaiki CRAB-1", "dana@example.com"),
    )
    .await
    .assert_ok()
    .assert_json(json!({ "linked": 1, "resolved": [] }));
    assert!(IssueCommit::query().first().await?.unwrap().closes);
    assert_eq!(Issue::find_or_fail(card.id).await?.status, Status::InProgress);

    app.put("/manage/plugins/source_control/settings")
        .acting_as(&admin)
        .form([("closing_words", "perbaiki"), ("on_fix", "resolve")])
        .await
        .assert_redirect();
    send(&app, &repository, push("2222222", "Fixes CRAB-1", "dana@example.com"))
        .await
        .assert_json(json!({ "resolved": [] }));
    send(
        &app,
        &repository,
        push("3333333", "perbaiki CRAB-1", "dana@example.com"),
    )
    .await
    .assert_json(json!({ "resolved": ["CRAB-1"] }));

    Ok(())
}

#[laravel::test]
async fn a_commit_counts_once_however_often_it_is_pushed(app: Application) -> laravel::Result<()> {
    let (project, repository, developer) = connected(&app).await?;
    issue(&project, &developer, 1, Status::New).await?;

    for kept in [1, 0] {
        send(
            &app,
            &repository,
            push("abcdef0", "Start on CRAB-1", "dana@example.com"),
        )
        .await
        .assert_ok()
        .assert_json(json!({ "kept": kept }));
    }

    assert_eq!(Commit::query().count().await?, 1);
    assert_eq!(IssueCommit::query().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn gitlab_and_gitea_pushes_are_accepted(app: Application) -> laravel::Result<()> {
    let (project, repository, developer) = connected(&app).await?;
    issue(&project, &developer, 1, Status::New).await?;
    let url = format!("/api/repositories/{}/pushes", repository.id);

    app.post(&url)
        .header("content-type", "application/json")
        .header("x-gitlab-token", SECRET)
        .body(push("3333333", "Mention CRAB-1", "dana@example.com"))
        .await
        .assert_ok()
        .assert_json(json!({ "linked": 1 }));

    let body = push("4444444", "Mention CRAB-1 again", "dana@example.com");
    let signature = signature(&body);
    app.post(&url)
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
    let (_, repository, _) = connected(&app).await?;
    let url = format!("/api/repositories/{}/pushes", repository.id);
    let body = push("5555555", "Fixes CRAB-1", "dana@example.com");

    app.post(&url)
        .header("content-type", "application/json")
        .header("x-hub-signature-256", "sha256=00ff")
        .body(body.clone())
        .await
        .assert_unauthorized();
    app.post(&url)
        .header("content-type", "application/json")
        .header("x-gitlab-token", "a-guess")
        .body(body.clone())
        .await
        .assert_unauthorized();
    app.post(&url)
        .header("content-type", "application/json")
        .body(body.clone())
        .await
        .assert_unauthorized();

    // A repository without a secret doesn't say whether it exists.
    let lone = Repository::factory().create().await?;
    send(&app, &lone, body).await.assert_not_found();

    assert_eq!(Commit::query().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn managers_add_change_and_remove_repositories(app: Application) -> laravel::Result<()> {
    turn_on(&app).await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let manager = member(&project, Role::Manager, "mia@example.com").await?;
    let developer = member(&project, Role::Developer, "dana@example.com").await?;
    let fields = [
        ("name", "hunt"),
        ("host", "gitlab"),
        ("url", "https://gitlab.com/crab/hunt"),
        ("branches", "main"),
        ("access_token", "glpat-read"),
    ];

    app.post("/projects/CRAB/repositories")
        .acting_as(&developer)
        .form(fields)
        .await
        .assert_forbidden();
    app.post("/projects/CRAB/repositories")
        .acting_as(&manager)
        .form([
            ("name", ""),
            ("host", "github"),
            ("url", "not a url"),
            ("branches", "main"),
        ])
        .await
        .assert_invalid(&["name", "url"]);

    app.post("/projects/CRAB/repositories")
        .acting_as(&manager)
        .form(fields)
        .await
        .assert_redirect();
    let repository = Repository::query().first().await?.unwrap();
    assert_eq!(repository.host, Host::Gitlab);
    assert_eq!(
        repository.access_token.as_deref().map(String::as_str),
        Some("glpat-read")
    );
    let secret = repository.webhook_secret.clone().unwrap().to_string();
    assert_eq!(secret.len(), 40);

    app.post("/projects/CRAB/repositories")
        .acting_as(&manager)
        .form(fields)
        .await
        .assert_invalid(&["name"]);

    let path = format!("/projects/CRAB/repositories/{}", repository.id);
    app.get(format!("{path}/edit"))
        .acting_as(&manager)
        .await
        .assert_inertia()
        .component("Repositories/Edit")
        .equals("webhook.url", route!(pushes::store, &repository)?)
        .equals("webhook.secret", secret.as_str())
        .equals("has_token", true)
        .missing("repository.webhook_secret")
        .missing("repository.access_token");
    app.get(format!("{path}/edit"))
        .acting_as(&developer)
        .await
        .assert_forbidden();

    // Leaving the token empty keeps it; asking to forget it drops it.
    app.put(&path)
        .acting_as(&manager)
        .form([
            ("name", "hunt-api"),
            ("host", "gitlab"),
            ("url", "https://gitlab.com/crab/hunt"),
            ("branches", "*"),
        ])
        .await
        .assert_redirect();
    let repository = Repository::find_or_fail(repository.id).await?;
    assert_eq!(
        (repository.name.as_str(), repository.branches.as_str()),
        ("hunt-api", "*")
    );
    assert!(repository.access_token.is_some());
    app.put(&path)
        .acting_as(&manager)
        .form([
            ("name", "hunt-api"),
            ("host", "gitlab"),
            ("url", "https://gitlab.com/crab/hunt"),
            ("branches", "*"),
            ("forget_token", "true"),
        ])
        .await
        .assert_redirect();
    assert!(Repository::find_or_fail(repository.id).await?.access_token.is_none());

    app.post(format!("{path}/webhook-secret"))
        .acting_as(&manager)
        .await
        .assert_redirect();
    let renewed = Repository::find_or_fail(repository.id)
        .await?
        .webhook_secret
        .unwrap()
        .to_string();
    assert_ne!(renewed, secret);

    app.delete(&path).acting_as(&developer).await.assert_forbidden();
    app.delete(&path)
        .acting_as(&manager)
        .await
        .assert_redirect_to("/projects/CRAB/repositories");
    assert_eq!(Repository::query().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn everyone_who_sees_the_project_browses_its_commits(app: Application) -> laravel::Result<()> {
    let (mut project, repository, developer) = connected(&app).await?;
    issue(&project, &developer, 1, Status::New).await?;
    send(
        &app,
        &repository,
        push("aaaaaaa1", "Mention CRAB-1 in the login", "dana@example.com"),
    )
    .await;
    send(
        &app,
        &repository,
        push_to("release/1.0", "bbbbbbb2", "Bump the version", "dana@example.com"),
    )
    .await;
    let outsider = User::factory().create().await?;
    let viewer = member(&project, Role::Viewer, "vic@example.com").await?;
    let path = format!("/projects/CRAB/repositories/{}", repository.id);

    app.get("/projects/CRAB/repositories")
        .acting_as(&viewer)
        .await
        .assert_inertia()
        .component("Repositories/Index")
        .equals("repositories.0.commits", 2)
        .has_count("commits", 2)
        .equals("manages", false);

    app.get(&path)
        .acting_as(&viewer)
        .await
        .assert_inertia()
        .component("Repositories/Show")
        .equals("total", 2)
        .has_count("commits.data", 2)
        .has_count("branches", 2);
    app.get(format!("{path}?q=login"))
        .acting_as(&viewer)
        .await
        .assert_inertia()
        .has_count("commits.data", 1)
        .equals("commits.data.0.issues.0.number", 1);
    app.get(format!("{path}?branch=release/1.0"))
        .acting_as(&viewer)
        .await
        .assert_inertia()
        .has_count("commits.data", 1)
        .equals("commits.data.0.short_sha", "bbbbbbb");

    app.get(format!("{path}/commits/aaaaaaa1"))
        .acting_as(&viewer)
        .await
        .assert_inertia()
        .component("Commits/Show")
        .equals("commit.author_name", "Dana Developer")
        .equals("commit.author", developer.name.as_str())
        .has_count("files", 3)
        .equals("issues.0.number", 1)
        .equals("can_link", false);

    // A private project's code stays with its members, and repositories stay under their project.
    update!(project {
        visibility: Visibility::Private
    })
    .await?;
    app.get(&path).acting_as(&outsider).await.assert_not_found();
    create!(Project::factory() { key: "LONE" }).await?;
    app.get(format!("/projects/LONE/repositories/{}", repository.id))
        .acting_as(&developer)
        .await
        .assert_not_found();

    Ok(())
}

#[laravel::test]
async fn people_who_change_an_issue_link_commits_to_it_by_hand(app: Application) -> laravel::Result<()> {
    let (project, repository, developer) = connected(&app).await?;
    let viewer = member(&project, Role::Viewer, "vic@example.com").await?;
    issue(&project, &developer, 4, Status::New).await?;
    send(
        &app,
        &repository,
        push("ccccccc3", "Refactor the router", "dana@example.com"),
    )
    .await;
    let links = format!(
        "/projects/CRAB/repositories/{}/commits/ccccccc3/issue-links",
        repository.id
    );

    app.post(&links)
        .acting_as(&viewer)
        .form([("issue", "CRAB-4")])
        .await
        .assert_forbidden();
    app.post(&links)
        .acting_as(&developer)
        .form([("issue", "CRAB-99")])
        .await
        .assert_invalid(&["issue"]);
    app.post(&links)
        .acting_as(&developer)
        .form([("issue", "#4")])
        .await
        .assert_redirect();
    app.post(&links)
        .acting_as(&developer)
        .form([("issue", "CRAB-4")])
        .await
        .assert_invalid(&["issue"]);

    let link = IssueCommit::query().first().await?.unwrap();
    assert_eq!((link.user_id, link.closes), (Some(developer.id), false));
    app.get("/projects/CRAB/issues/4")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("activity.0.manual", true)
        .equals("activity.0.user", developer.name.as_str());

    app.delete(format!("{links}/{}", link.id))
        .acting_as(&viewer)
        .await
        .assert_forbidden();
    app.delete(format!("{links}/{}", link.id))
        .acting_as(&developer)
        .await
        .assert_redirect();
    assert_eq!(IssueCommit::query().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn managers_import_history_in_the_background(app: Application) -> laravel::Result<()> {
    let (project, repository, developer) = connected(&app).await?;
    let manager = member(&project, Role::Manager, "mia@example.com").await?;
    let queue = queue::fake();
    let imports = format!("/projects/CRAB/repositories/{}/imports", repository.id);

    app.post(&imports).acting_as(&developer).await.assert_forbidden();
    app.post(&imports)
        .acting_as(&manager)
        .json(json!({ "everything": true }))
        .await
        .assert_redirect();
    queue.assert_pushed_where::<ImportCommits>(|job| job.everything && job.repository.id == repository.id);

    Ok(())
}

#[laravel::test]
async fn importing_reads_each_branch_from_github(app: Application) -> laravel::Result<()> {
    let (project, mut repository, developer) = connected(&app).await?;
    update!(repository { branches: "*" }).await?;
    let card = issue(&project, &developer, 1, Status::InProgress).await?;
    let commit = |sha: &str, message: &str| {
        json!({
            "sha": sha,
            "html_url": format!("https://github.com/crab/hunt/commit/{sha}"),
            "commit": {
                "message": message,
                "author": { "name": "Dana Developer", "email": "dana@example.com", "date": "2026-11-01T09:00:00Z" },
            },
        })
    };
    let http = client::fake()
        .with(
            "api.github.com/repos/crab/hunt/branches*",
            json!([{ "name": "main" }, { "name": "dev" }]),
        )
        .with(
            "api.github.com/repos/crab/hunt/commits?sha=main*",
            json!([commit("1111111aaa", "Fixes CRAB-1"), commit("2222222bbb", "Start")]),
        )
        .with(
            "api.github.com/repos/crab/hunt/commits?sha=dev*",
            json!([commit("1111111aaa", "Fixes CRAB-1")]),
        )
        .prevent_stray_requests();

    app.job(ImportCommits {
        repository: Repository::find_or_fail(repository.id).await?,
        everything: false,
    })
    .await
    .assert_succeeded();

    http.assert_sent_count(3);
    assert_eq!(Commit::query().count().await?, 2);
    // History links to issues but never moves them.
    assert_eq!(IssueCommit::query().count().await?, 1);
    assert_eq!(Issue::find_or_fail(card.id).await?.status, Status::InProgress);
    let repository = Repository::find_or_fail(repository.id).await?;
    assert!(repository.imported_at.is_some());
    assert!(repository.import_error.is_none());

    Ok(())
}

#[laravel::test]
async fn importing_reads_gitlab_and_gitea_shapes(app: Application) -> laravel::Result<()> {
    let (_, mut repository, _) = connected(&app).await?;
    update!(repository {
        host: Host::Gitlab,
        url: "https://gitlab.com/crab/hunt",
        branches: "main"
    })
    .await?;
    let _http = client::fake()
        .with(
            "gitlab.com/api/v4/projects/crab%2Fhunt/repository/commits*",
            json!([{
                "id": "3333333ccc",
                "message": "From GitLab",
                "author_name": "Gil",
                "author_email": "gil@example.com",
                "authored_date": "2026-11-02T09:00:00Z",
                "web_url": "https://gitlab.com/crab/hunt/-/commit/3333333ccc",
            }]),
        )
        .with(
            "codeberg.org/api/v1/repos/crab/hunt/commits*",
            json!([{
                "sha": "4444444ddd",
                "html_url": "https://codeberg.org/crab/hunt/commit/4444444ddd",
                "commit": { "message": "From Forgejo", "author": { "name": "Fay", "email": "fay@example.com", "date": "2026-11-03T09:00:00Z" } },
                "files": [{ "filename": "src/main.rs", "status": "modified" }],
            }]),
        )
        .prevent_stray_requests();

    app.job(ImportCommits {
        repository: Repository::find_or_fail(repository.id).await?,
        everything: false,
    })
    .await
    .assert_succeeded();
    update!(repository {
        host: Host::Forgejo,
        url: "https://codeberg.org/crab/hunt"
    })
    .await?;
    app.job(ImportCommits {
        repository: Repository::find_or_fail(repository.id).await?,
        everything: false,
    })
    .await
    .assert_succeeded();

    let gitlab = Commit::query()
        .filter(Commit::sha.eq("3333333ccc"))
        .first()
        .await?
        .unwrap();
    assert_eq!(gitlab.author_name, "Gil");
    let forgejo = Commit::query()
        .filter(Commit::sha.eq("4444444ddd"))
        .first()
        .await?
        .unwrap();
    assert_eq!(
        CommitFile::query()
            .filter(CommitFile::commit_id.eq(forgejo.id))
            .count()
            .await?,
        1
    );

    Ok(())
}

#[laravel::test]
async fn an_import_the_host_turns_away_says_why(app: Application) -> laravel::Result<()> {
    let (_, repository, _) = connected(&app).await?;
    let _http = client::fake().with("api.github.com/*", 404).prevent_stray_requests();

    app.job(ImportCommits {
        repository: Repository::find_or_fail(repository.id).await?,
        everything: true,
    })
    .await
    .assert_succeeded();

    let repository = Repository::find_or_fail(repository.id).await?;
    assert!(repository.import_error.unwrap().contains("access token"));
    assert!(repository.imported_at.is_none());

    Ok(())
}

#[laravel::test]
async fn imports_never_reach_the_servers_own_network(app: Application) -> laravel::Result<()> {
    let (_, repository, _) = connected(&app).await?;
    let _http = client::fake().prevent_stray_requests();

    for url in [
        "http://github.example.com/crabhunt/app",
        "https://169.254.169.254/latest/meta-data",
        "https://127.0.0.1/crabhunt/app",
        "https://10.0.0.8/crabhunt/app",
        "https://[::1]/crabhunt/app",
        "https://[::ffff:192.168.1.1]/crabhunt/app",
        "https://localhost/crabhunt/app",
    ] {
        let mut target = Repository::find_or_fail(repository.id).await?;
        update!(target {
            host: Host::Gitea,
            url: url
        })
        .await?;

        app.job(ImportCommits {
            repository: target,
            everything: false,
        })
        .await
        .assert_succeeded();

        let target = Repository::find_or_fail(repository.id).await?;
        assert_eq!(
            target.import_error.as_deref(),
            Some("Imports only read hosts at a public address, over https."),
            "{url}"
        );
    }

    Ok(())
}

#[laravel::test]
async fn uninstalling_the_plugin_removes_repositories_and_their_commits(app: Application) -> laravel::Result<()> {
    let (_, repository, _) = connected(&app).await?;
    let admin = User::query().filter(User::is_admin.eq(true)).first().await?.unwrap();
    send(&app, &repository, push("ddddddd4", "Anything", "dana@example.com")).await;

    app.delete("/manage/plugins/source_control/installation")
        .acting_as(&admin)
        .await
        .assert_redirect();

    assert_eq!(Repository::query().count().await?, 0);
    assert_eq!(Commit::query().count().await?, 0);

    Ok(())
}
