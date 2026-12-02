use app::models::{Attachment, Comment, Issue, Project, ProjectMember, Role, User};
use laravel::http::client::Attachment as Upload;
use laravel::model::create;
use laravel::storage;
use laravel::testing::prelude::*;

/// The smallest valid PNG: a single transparent pixel.
const PNG: &[u8] = &[
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, 0x89, 0x00, 0x00, 0x00, 0x0D, 0x49,
    0x44, 0x41, 0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00, 0x00,
    0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82,
];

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

fn issue_form() -> [(&'static str, &'static str); 4] {
    [
        ("title", "Checkout crashes"),
        ("category", "bug"),
        ("priority", "high"),
        ("severity", "major"),
    ]
}

#[laravel::test]
async fn new_issues_keep_their_screenshots_and_logs(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("local")?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = member(&project, Role::Reporter).await?;

    app.post("/projects/CRAB/issues")
        .acting_as(&reporter)
        .form(issue_form())
        .attach("attachments[]", Upload::from_data(PNG.to_vec(), "checkout.png"))
        .attach(
            "attachments[]",
            Upload::from_data(b"ERROR payment timeout\n".to_vec(), "server.log"),
        )
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    let files = Attachment::query().order_by(Attachment::id).get().await?;
    assert_eq!(files.len(), 2);
    assert_eq!(
        (files[0].name.as_str(), files[0].mime.as_str()),
        ("checkout.png", "image/png")
    );
    assert_eq!(
        (files[1].name.as_str(), files[1].mime.as_str()),
        ("server.log", "text/plain")
    );
    assert!(
        files
            .iter()
            .all(|file| file.comment_id.is_none() && file.user_id == Some(reporter.id))
    );
    disk.assert_exists(&files[0].path).await;
    disk.assert_contents(&files[1].path, "ERROR payment timeout\n").await;

    app.get("/projects/CRAB/issues/1/edit")
        .acting_as(&reporter)
        .await
        .assert_inertia()
        .has_count("attachments", 2)
        .equals("attachments.0.name", "checkout.png");

    Ok(())
}

#[laravel::test]
async fn files_that_are_not_what_they_claim_are_rejected(app: Application) -> laravel::Result<()> {
    storage::fake("local")?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = member(&project, Role::Reporter).await?;

    for (name, bytes) in [
        ("photo.png", b"not really a picture".to_vec()),
        ("setup.exe", b"MZ\x90\x00".to_vec()),
        ("dump.log", vec![0xFF, 0xFE, 0x00, 0xD8]),
    ] {
        app.post("/projects/CRAB/issues")
            .acting_as(&reporter)
            .from("/projects/CRAB/issues/create")
            .form(issue_form())
            .attach("attachments[]", Upload::from_data(bytes, name))
            .await
            .assert_redirect_back_with_errors(&["attachments"]);
    }

    app.assert_database_count("issues", 0).await;
    app.assert_database_count("attachments", 0).await;

    Ok(())
}

#[laravel::test]
async fn comments_carry_files_into_the_timeline(app: Application) -> laravel::Result<()> {
    storage::fake("local")?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    create!(Issue::factory() { project: &project, number: 1 }).await?;

    app.post("/projects/CRAB/issues/1/comments")
        .acting_as(&developer)
        .form([("body", "Here is the trace.")])
        .attach("attachments[]", Upload::from_data(PNG.to_vec(), "trace.png"))
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    let comment = Comment::query().first_or_fail().await?;
    let file = Attachment::query().first_or_fail().await?;
    assert_eq!(file.comment_id, Some(comment.id));

    app.get("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .has_count("attachments", 0)
        .has_count("activity.0.attachments", 1)
        .equals("activity.0.attachments.0.name", "trace.png")
        .equals(
            "activity.0.attachments.0.url",
            format!("/projects/CRAB/issues/1/attachments/{}", file.id),
        );

    Ok(())
}

#[laravel::test]
async fn only_people_who_see_the_project_can_open_its_files(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("local")?;
    disk.put("attachments/1/shot.png", PNG.to_vec()).await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let viewer = member(&project, Role::Viewer).await?;
    let outsider = User::factory().create().await?;
    let issue = create!(Issue::factory() { project: &project, number: 1 }).await?;
    let file = create!(Attachment::factory() {
        issue: &issue,
        name: "shot.png",
        path: "attachments/1/shot.png",
    })
    .await?;
    let url = format!("/projects/CRAB/issues/1/attachments/{}", file.id);

    app.get(&url)
        .acting_as(&viewer)
        .await
        .assert_ok()
        .assert_header("content-type", "image/png")
        .assert_header("content-disposition", "inline; filename=\"shot.png\"");
    app.get(format!("{url}?download=true"))
        .acting_as(&viewer)
        .await
        .assert_header("content-disposition", "attachment; filename=\"shot.png\"");
    app.get(&url).acting_as(&outsider).await.assert_status(404);

    Ok(())
}

#[laravel::test]
async fn uploaders_and_managers_remove_files(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("local")?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let uploader = member(&project, Role::Developer).await?;
    let colleague = member(&project, Role::Developer).await?;
    let manager = member(&project, Role::Manager).await?;
    let issue = create!(Issue::factory() { project: &project, number: 1 }).await?;

    let mut files = Vec::new();
    for name in ["a.png", "b.png"] {
        let path = format!("attachments/{}/{name}", issue.id);
        disk.put(&path, PNG.to_vec()).await?;
        files.push(create!(Attachment::factory() { issue: &issue, user_id: Some(uploader.id), path }).await?);
    }
    let url = |file: &Attachment| format!("/projects/CRAB/issues/1/attachments/{}", file.id);

    app.delete(url(&files[0]))
        .acting_as(&colleague)
        .await
        .assert_status(403);
    app.delete(url(&files[0]))
        .acting_as(&uploader)
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");
    app.delete(url(&files[1]))
        .acting_as(&manager)
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    app.assert_database_count("attachments", 0).await;
    disk.assert_missing(&files[0].path).await;
    disk.assert_missing(&files[1].path).await;

    Ok(())
}
