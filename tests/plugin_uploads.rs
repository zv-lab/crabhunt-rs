use std::path::PathBuf;
use std::process::Command;
use std::sync::OnceLock;

use app::models::{Comment, Issue, Project, ProjectMember, Role, User};
use app::plugins::wasm::DeliverPluginEvent;
use laravel::http::client::Attachment as Upload;
use laravel::model::create;
use laravel::queue;
use laravel::testing::prelude::*;

/// The Welcome plugin in `plugins/welcome`, built for WebAssembly once per test run.
fn welcome() -> Vec<u8> {
    static BUILT: OnceLock<PathBuf> = OnceLock::new();
    let path = BUILT.get_or_init(|| {
        let crate_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("plugins/welcome");
        let status = Command::new(env!("CARGO"))
            .args(["build", "--quiet", "--release", "--target", "wasm32-wasip2"])
            .current_dir(&crate_dir)
            .status()
            .expect("cargo runs");
        assert!(
            status.success(),
            "the Welcome plugin builds; is wasm32-wasip2 installed?"
        );
        crate_dir.join("target/wasm32-wasip2/release/crabhunt_plugin_welcome.wasm")
    });

    std::fs::read(path).expect("the built plugin is readable")
}

async fn upload(app: &Application, admin: &User) {
    app.post("/manage/plugins/uploads")
        .acting_as(admin)
        .from("/manage/plugins")
        .attach("module", Upload::from_data(welcome(), "welcome.wasm"))
        .await
        .assert_redirect_to("/manage/plugins");
}

fn report(title: &str) -> [(&'static str, String); 5] {
    [
        ("title", title.to_string()),
        ("description", String::new()),
        ("category", "bug".into()),
        ("priority", "high".into()),
        ("severity", "major".into()),
    ]
}

async fn reporter_in(project: &Project) -> laravel::Result<User> {
    let user = create!(User::factory() { name: "Ada" }).await?;
    create!(ProjectMember {
        project_id: project.id,
        user_id: user.id,
        role: Role::Reporter,
    })
    .await?;

    Ok(user)
}

#[laravel::test]
async fn only_administrators_upload_plugins(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/manage/plugins/uploads")
        .acting_as(&user)
        .attach("module", Upload::from_data(welcome(), "welcome.wasm"))
        .await
        .assert_status(403);
    app.delete("/manage/plugins/welcome/upload")
        .acting_as(&user)
        .await
        .assert_status(403);
    app.assert_database_count("wasm_plugins", 0).await;

    Ok(())
}

#[laravel::test]
async fn uploaded_plugins_list_what_they_may_do(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;

    upload(&app, &admin).await;

    app.get("/manage/plugins")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .equals("plugins.1.key", "welcome")
        .equals("plugins.1.source", "wasm")
        .equals("plugins.1.status", "available")
        .equals("plugins.1.permissions.0.key", "issues.comment")
        .equals("plugins.1.permissions.1.key", "event:issue.created");

    app.delete("/manage/plugins/welcome/upload")
        .acting_as(&admin)
        .from("/manage/plugins")
        .await
        .assert_redirect_to("/manage/plugins");
    app.assert_database_count("wasm_plugins", 0).await;

    Ok(())
}

#[laravel::test]
async fn files_that_are_not_plugins_are_refused(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;

    app.post("/manage/plugins/uploads")
        .acting_as(&admin)
        .from("/manage/plugins")
        .attach("module", Upload::from_data(b"not a plugin".to_vec(), "welcome.wasm"))
        .await
        .assert_invalid(&["module"]);
    app.assert_database_count("wasm_plugins", 0).await;

    Ok(())
}

#[laravel::test]
async fn installed_plugins_can_only_be_removed_after_uninstalling(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    upload(&app, &admin).await;
    app.post("/manage/plugins/welcome/installation")
        .acting_as(&admin)
        .await
        .assert_redirect();

    app.delete("/manage/plugins/welcome/upload")
        .acting_as(&admin)
        .from("/manage/plugins")
        .await
        .assert_invalid(&["plugin"]);
    app.assert_database_count("wasm_plugins", 1).await;

    Ok(())
}

#[laravel::test]
async fn events_are_queued_only_when_a_plugin_listens(app: Application) -> laravel::Result<()> {
    let queue = queue::fake().only::<DeliverPluginEvent>();
    let admin = User::factory().admin().create().await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = reporter_in(&project).await?;

    app.post("/projects/CRAB/issues")
        .acting_as(&reporter)
        .form(report("Nobody is listening"))
        .await
        .assert_redirect();
    queue.assert_nothing_pushed();

    upload(&app, &admin).await;
    app.post("/manage/plugins/welcome/installation")
        .acting_as(&admin)
        .await
        .assert_redirect();
    app.post("/projects/CRAB/issues")
        .acting_as(&reporter)
        .form(report("Checkout fails"))
        .await
        .assert_redirect();

    queue.assert_pushed_times::<DeliverPluginEvent>(1);
    queue.assert_pushed_where::<DeliverPluginEvent>(|job| {
        job.event == "issue.created" && job.payload["issue"]["reference"] == "CRAB-2" && job.payload["actor"] == "Ada"
    });

    Ok(())
}

#[laravel::test]
async fn the_welcome_plugin_comments_on_new_issues(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    upload(&app, &admin).await;
    app.post("/manage/plugins/welcome/installation")
        .acting_as(&admin)
        .await
        .assert_redirect();
    app.put("/manage/plugins/welcome/settings")
        .acting_as(&admin)
        .form([("message", "Thanks :name, we're on :issue.")])
        .await
        .assert_redirect();

    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = reporter_in(&project).await?;
    let issue = create!(Issue::factory() { project_id: project.id, reporter_id: reporter.id, number: 7 }).await?;
    let event = app::plugins::wasm::IssueEvent::new(&project, &issue, &reporter)?;

    DeliverPluginEvent {
        event: "issue.created".into(),
        payload: serde_json::to_value(event)?,
    }
    .dispatch_sync()
    .await?;

    let comment = Comment::first_where(Comment::issue_id.eq(issue.id))
        .await?
        .expect("the plugin commented");
    assert_eq!(comment.body, "Thanks Ada, we're on CRAB-7.");
    assert_eq!(comment.plugin.as_deref(), Some("welcome"));
    assert_eq!(comment.user_id, None);

    app.get("/projects/CRAB/issues/7")
        .acting_as(&reporter)
        .await
        .assert_inertia()
        .equals("activity.0.plugin", "Welcome")
        .equals("activity.0.user", serde_json::Value::Null);

    Ok(())
}
