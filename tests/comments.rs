use app::models::{Comment, Issue, Project, ProjectMember, Role, User};
use laravel::model::create;
use laravel::testing::prelude::*;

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

async fn setup() -> laravel::Result<(Project, Issue)> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let issue = create!(Issue::factory() { project_id: project.id, number: 1 }).await?;

    Ok((project, issue))
}

async fn comment(issue: &Issue, author: &User, body: &'static str) -> laravel::Result<Comment> {
    create!(Comment::factory() { issue_id: issue.id, user_id: Some(author.id), body }).await
}

#[laravel::test]
async fn reporters_can_comment_but_viewers_cannot(app: Application) -> laravel::Result<()> {
    let (project, issue) = setup().await?;
    let reporter = member(&project, Role::Reporter).await?;
    let viewer = member(&project, Role::Viewer).await?;

    app.post("/projects/CRAB/issues/1/comments")
        .acting_as(&viewer)
        .form([("body", "Me too")])
        .await
        .assert_status(403);

    app.post("/projects/CRAB/issues/1/comments")
        .acting_as(&reporter)
        .form([("body", "Happens on Firefox as well.")])
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    app.assert_database_has(
        "comments",
        json!({ "issue_id": issue.id, "user_id": reporter.id, "body": "Happens on Firefox as well." }),
    )
    .await;
    app.assert_database_count("comments", 1).await;

    Ok(())
}

#[laravel::test]
async fn empty_comments_are_rejected(app: Application) -> laravel::Result<()> {
    let (project, _) = setup().await?;
    let reporter = member(&project, Role::Reporter).await?;

    app.post("/projects/CRAB/issues/1/comments")
        .acting_as(&reporter)
        .from("/projects/CRAB/issues/1")
        .form([("body", "   ")])
        .await
        .assert_redirect_back_with_errors(&["body"]);

    Ok(())
}

#[laravel::test]
async fn only_the_author_can_edit_a_comment(app: Application) -> laravel::Result<()> {
    let (project, issue) = setup().await?;
    let author = member(&project, Role::Reporter).await?;
    let manager = member(&project, Role::Manager).await?;
    let comment = comment(&issue, &author, "Typo in teh title").await?;
    let url = format!("/projects/CRAB/issues/1/comments/{}", comment.id);

    app.put(&url)
        .acting_as(&manager)
        .form([("body", "Rewritten")])
        .await
        .assert_status(403);

    app.put(&url)
        .acting_as(&author)
        .form([("body", "Typo in the title")])
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    app.assert_database_has("comments", json!({ "id": comment.id, "body": "Typo in the title" }))
        .await;

    Ok(())
}

#[laravel::test]
async fn authors_and_managers_can_delete_comments(app: Application) -> laravel::Result<()> {
    let (project, issue) = setup().await?;
    let author = member(&project, Role::Reporter).await?;
    let developer = member(&project, Role::Developer).await?;
    let manager = member(&project, Role::Manager).await?;
    let first = comment(&issue, &author, "First").await?;
    let second = comment(&issue, &author, "Second").await?;

    app.delete(format!("/projects/CRAB/issues/1/comments/{}", first.id))
        .acting_as(&developer)
        .await
        .assert_status(403);

    for (user, comment) in [(&author, &first), (&manager, &second)] {
        app.delete(format!("/projects/CRAB/issues/1/comments/{}", comment.id))
            .acting_as(user)
            .await
            .assert_redirect_to("/projects/CRAB/issues/1");
    }

    app.assert_database_count("comments", 0).await;

    Ok(())
}

#[laravel::test]
async fn comments_only_resolve_under_their_own_issue(app: Application) -> laravel::Result<()> {
    let (project, _) = setup().await?;
    let author = member(&project, Role::Reporter).await?;
    let other = create!(Issue::factory() { project_id: project.id, number: 2 }).await?;
    let elsewhere = comment(&other, &author, "On issue two").await?;

    app.delete(format!("/projects/CRAB/issues/1/comments/{}", elsewhere.id))
        .acting_as(&author)
        .await
        .assert_not_found();

    app.assert_database_count("comments", 1).await;

    Ok(())
}

#[laravel::test]
async fn the_timeline_mixes_comments_and_changes_in_order(app: Application) -> laravel::Result<()> {
    let (project, _) = setup().await?;
    let developer = member(&project, Role::Developer).await?;
    let manager = member(&project, Role::Manager).await?;

    app.post("/projects/CRAB/issues/1/comments")
        .acting_as(&developer)
        .form([("body", "Looking into it.")])
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");
    app.post("/projects/CRAB/issues/1/status-changes")
        .from("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .form([("status", "in_progress")])
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    app.get("/projects/CRAB/issues/1")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .has_count("activity", 2)
        .equals("activity.0.type", "comment")
        .equals("activity.0.body", "Looking into it.")
        .equals("activity.0.can_update", false)
        .equals("activity.0.can_delete", true)
        .equals("activity.1.type", "status")
        .equals("activity.1.to", "in_progress")
        .equals("can.comment", true);

    Ok(())
}
