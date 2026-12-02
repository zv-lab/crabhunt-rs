use app::models::{Project, ProjectMember, Role, User, WikiFile, WikiPage, WikiRevision};
use laravel::http::client::Attachment as Upload;
use laravel::model::create;
use laravel::storage;
use laravel::testing::prelude::*;
use serde_json::json;

async fn member(project: &Project, role: Role) -> laravel::Result<User> {
    let user = User::factory().create().await?;
    create!(ProjectMember {
        project_id: project.id,
        user_id: user.id,
        role,
    })
    .await?;

    Ok(user)
}

/// A page written by `user`, with its first revision, as the wiki would save it.
async fn page(project: &Project, user: &User, slug: &str, title: &str, body: &str) -> laravel::Result<WikiPage> {
    let page = create!(WikiPage {
        project_id: project.id,
        slug: slug.to_string(),
        title: title.to_string(),
        body: body.to_string(),
        user_id: Some(user.id),
    })
    .await?;
    page.keep_revision(app::models::Edit {
        user,
        summary: None,
        restored_from: None,
    })
    .await?;

    Ok(page)
}

#[laravel::test]
async fn the_wiki_opens_on_its_home_page_or_invites_writing_one(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;

    app.get("/projects/CRAB/wiki")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .component("Wiki/Show")
        .equals("page", json!(null))
        .equals("can.create", true);

    page(&project, &developer, "home", "Home", "Start with [[setup]].").await?;
    page(&project, &developer, "setup", "Setup", "Run `just dev`.").await?;

    app.get("/projects/CRAB/wiki")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("page.slug", "home")
        .equals("page.revisions", 1)
        .has_count("pages", 2)
        .equals("pages.0.slug", "home");

    Ok(())
}

#[laravel::test]
async fn developers_write_pages_and_each_save_keeps_a_revision(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;

    app.get("/projects/CRAB/wiki/create?slug=release-checklist")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals(
            "draft",
            json!({ "slug": "release-checklist", "title": "Release checklist" }),
        );

    app.post("/projects/CRAB/wiki")
        .acting_as(&developer)
        .form([
            ("slug", "release-checklist"),
            ("title", "Release checklist"),
            ("body", "1. Tag the release"),
        ])
        .await
        .assert_redirect_to("/projects/CRAB/wiki/release-checklist");

    app.put("/projects/CRAB/wiki/release-checklist")
        .acting_as(&developer)
        .form([
            ("title", "Release checklist"),
            ("body", "1. Tag the release\n2. Announce it"),
            ("summary", "Add the announcement"),
        ])
        .await
        .assert_redirect_to("/projects/CRAB/wiki/release-checklist");

    // Saving without changes adds nothing to the history.
    app.put("/projects/CRAB/wiki/release-checklist")
        .acting_as(&developer)
        .form([
            ("title", "Release checklist"),
            ("body", "1. Tag the release\n2. Announce it"),
        ])
        .await
        .assert_redirect_to("/projects/CRAB/wiki/release-checklist");

    app.assert_database_count("wiki_revisions", 2).await;
    app.assert_database_has(
        "wiki_revisions",
        json!({ "number": 2, "summary": "Add the announcement", "user_id": developer.id }),
    )
    .await;

    app.get("/projects/CRAB/wiki/release-checklist/revisions")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .has_count("revisions", 2)
        .equals("revisions.0.number", 2)
        .equals("revisions.0.author", developer.name.as_str());

    app.get("/projects/CRAB/wiki/release-checklist/revisions/2")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("previous.body", "1. Tag the release")
        .equals("revision.is_latest", true);

    Ok(())
}

#[laravel::test]
async fn page_names_are_checked_and_unique_within_a_project(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let other = create!(Project::factory() { key: "SHELL" }).await?;
    let developer = member(&project, Role::Developer).await?;
    create!(ProjectMember {
        project_id: other.id,
        user_id: developer.id,
        role: Role::Developer,
    })
    .await?;
    page(&project, &developer, "setup", "Setup", "Steps").await?;

    for slug in ["Has spaces", "under_score", "create", "setup"] {
        app.post("/projects/CRAB/wiki")
            .acting_as(&developer)
            .from("/projects/CRAB/wiki/create")
            .form([("slug", slug), ("title", "Title"), ("body", "Text")])
            .await
            .assert_redirect_back_with_errors(&["slug"]);
    }

    // Another project may use the same name.
    app.post("/projects/SHELL/wiki")
        .acting_as(&developer)
        .form([("slug", "setup"), ("title", "Setup"), ("body", "Other steps")])
        .await
        .assert_redirect_to("/projects/SHELL/wiki/setup");

    Ok(())
}

#[laravel::test]
async fn readers_see_the_wiki_but_only_developers_and_managers_change_it(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory().public() { key: "CRAB" }).await?;
    let secret = create!(Project::factory() { key: "VAULT" }).await?;
    let developer = member(&project, Role::Developer).await?;
    let reporter = member(&project, Role::Reporter).await?;
    let outsider = User::factory().create().await?;
    page(&project, &developer, "home", "Home", "Welcome").await?;
    page(&secret, &developer, "home", "Home", "Hidden").await?;

    app.get("/projects/CRAB/wiki/home")
        .acting_as(&outsider)
        .await
        .assert_inertia()
        .equals("can", json!({ "create": false, "update": false, "delete": false }));
    app.get("/projects/VAULT/wiki/home")
        .acting_as(&outsider)
        .await
        .assert_not_found();

    app.get("/projects/CRAB/wiki/create")
        .acting_as(&reporter)
        .await
        .assert_status(403);
    app.post("/projects/CRAB/wiki")
        .acting_as(&reporter)
        .form([("slug", "notes"), ("title", "Notes"), ("body", "Text")])
        .await
        .assert_status(403);
    app.put("/projects/CRAB/wiki/home")
        .acting_as(&reporter)
        .form([("title", "Home"), ("body", "Changed")])
        .await
        .assert_status(403);
    app.delete("/projects/CRAB/wiki/home")
        .acting_as(&developer)
        .await
        .assert_status(403);

    app.assert_database_has("wiki_pages", json!({ "slug": "home", "body": "Welcome" }))
        .await;

    Ok(())
}

#[laravel::test]
async fn restoring_a_revision_brings_it_back_as_the_newest(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    page(&project, &developer, "setup", "Setup", "First draft").await?;

    app.put("/projects/CRAB/wiki/setup")
        .acting_as(&developer)
        .form([("title", "Setup"), ("body", "Second draft")])
        .await
        .assert_redirect_to("/projects/CRAB/wiki/setup");

    app.post("/projects/CRAB/wiki/setup/revisions/1/restoration")
        .acting_as(&developer)
        .await
        .assert_redirect_to("/projects/CRAB/wiki/setup");

    let page = WikiPage::query().first_or_fail().await?;
    assert_eq!(page.body, "First draft");
    let latest = WikiRevision::query()
        .order_by(WikiRevision::number.desc())
        .first_or_fail()
        .await?;
    assert_eq!((latest.number, latest.restored_from), (3, Some(1)));

    Ok(())
}

#[laravel::test]
async fn searching_finds_pages_by_title_or_text(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let other = create!(Project::factory() { key: "SHELL" }).await?;
    let developer = member(&project, Role::Developer).await?;
    page(
        &project,
        &developer,
        "deploys",
        "Deploys",
        "Roll back with the rollback script.",
    )
    .await?;
    page(
        &project,
        &developer,
        "rollback-plan",
        "Rollback plan",
        "## When things break

- See [[deploys|the deploy page]] and run `rollback`.",
    )
    .await?;
    page(&project, &developer, "setup", "Setup", "Install Rust.").await?;
    page(&other, &developer, "rollback", "Rollback", "Not this project.").await?;

    app.get("/projects/CRAB/wiki/search?q=ROLLBACK")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .component("Wiki/Search")
        .has_count("results", 2)
        .equals("results.0.slug", "deploys")
        .equals("results.0.excerpt", "Roll back with the rollback script.")
        .equals("results.1.slug", "rollback-plan")
        .equals(
            "results.1.excerpt",
            "When things break See the deploy page and run rollback.",
        );

    Ok(())
}

#[laravel::test]
async fn managers_move_pages_to_projects_they_also_manage(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let managed = create!(Project::factory() { key: "SHELL" }).await?;
    let foreign = create!(Project::factory() { key: "REEF" }).await?;
    let manager = member(&project, Role::Manager).await?;
    for (target, role) in [(&managed, Role::Manager), (&foreign, Role::Developer)] {
        create!(ProjectMember {
            project_id: target.id,
            user_id: manager.id,
            role,
        })
        .await?;
    }
    page(&project, &manager, "runbook", "Runbook", "On-call steps").await?;
    page(&managed, &manager, "home", "Home", "Shell home").await?;
    page(&project, &manager, "home", "Home", "Crab home").await?;

    app.get("/projects/CRAB/wiki/runbook")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .has_count("destinations", 1)
        .equals("destinations.0.key", "SHELL");

    for (target, body) in [("REEF", "runbook"), ("CRAB", "runbook"), ("SHELL", "home")] {
        let url = format!("/projects/CRAB/wiki/{body}/move");
        app.post(&url)
            .acting_as(&manager)
            .from("/projects/CRAB/wiki/runbook")
            .form([("project", target)])
            .await
            .assert_redirect_back_with_errors(&["project"]);
    }

    app.post("/projects/CRAB/wiki/runbook/move")
        .acting_as(&manager)
        .form([("project", "shell")])
        .await
        .assert_redirect_to("/projects/SHELL/wiki/runbook");

    app.assert_database_has("wiki_pages", json!({ "slug": "runbook", "project_id": managed.id }))
        .await;
    app.assert_database_count("wiki_revisions", 3).await;

    Ok(())
}

#[laravel::test]
async fn pages_keep_their_files_until_they_are_deleted(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("local")?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let manager = member(&project, Role::Manager).await?;

    app.post("/projects/CRAB/wiki")
        .acting_as(&manager)
        .form([
            ("slug", "diagrams"),
            ("title", "Diagrams"),
            ("body", "![Flow](flow.log)"),
        ])
        .attach("attachments[]", Upload::from_data(b"step one\n".to_vec(), "flow.log"))
        .await
        .assert_redirect_to("/projects/CRAB/wiki/diagrams");

    let file = WikiFile::query().first_or_fail().await?;
    disk.assert_contents(&file.path, "step one\n").await;

    app.get("/projects/CRAB/wiki/diagrams")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .has_count("files", 1)
        .equals(
            "files.0.url",
            format!("/projects/CRAB/wiki/diagrams/files/{}", file.id).as_str(),
        );
    app.get(format!("/projects/CRAB/wiki/diagrams/files/{}", file.id))
        .acting_as(&manager)
        .await
        .assert_ok();

    // A file is only reachable through the page it belongs to.
    page(&project, &manager, "notes", "Notes", "").await?;
    let shell = create!(Project::factory() { key: "SHELL" }).await?;
    create!(ProjectMember {
        project_id: shell.id,
        user_id: manager.id,
        role: Role::Manager,
    })
    .await?;
    page(&shell, &manager, "diagrams", "Diagrams", "").await?;
    for elsewhere in ["/projects/CRAB/wiki/notes", "/projects/SHELL/wiki/diagrams"] {
        let url = format!("{elsewhere}/files/{}", file.id);
        app.get(&url).acting_as(&manager).await.assert_not_found();
        app.delete(&url).acting_as(&manager).await.assert_not_found();
    }
    app.assert_database_count("wiki_files", 1).await;

    app.delete("/projects/CRAB/wiki/diagrams")
        .acting_as(&manager)
        .await
        .assert_redirect_to("/projects/CRAB/wiki");

    disk.assert_missing(&file.path).await;
    app.assert_database_count("wiki_pages", 2).await;
    app.assert_database_count("wiki_files", 0).await;

    Ok(())
}
