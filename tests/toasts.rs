use app::models::{Issue, Project, ProjectMember, Role, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn moving_an_issue_flashes_a_toast_onto_the_next_page(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = User::factory().create().await?;
    create!(ProjectMember {
        project_id: project.id,
        user_id: developer.id,
        role: Role::Developer,
    })
    .await?;
    create!(Issue::factory() { project: &project, number: 1, title: "Login fails" }).await?;

    app.post("/projects/CRAB/issues/1/status-changes")
        .from("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .form([("status", "in_progress")])
        .follow_redirects()
        .await
        .assert_inertia()
        .component("Issues/Show")
        .flash("toast.type", "success")
        .flash("toast.title", "Moved to :status")
        .flash("toast.terms.status", "In progress")
        .flash("toast.params.issue", "CRAB-1")
        .flash("toast.params.title", "Login fails");

    app.get("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .missing_flash("toast");

    Ok(())
}

#[laravel::test]
async fn the_chosen_language_is_saved_on_the_account(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.put("/locale")
        .acting_as(&user)
        .from("/")
        .form([("locale", "id")])
        .follow_redirects()
        .await
        .assert_inertia()
        .equals("locale", "id")
        .flash("toast.title", "Language changed")
        .flash("toast.params.language", "Bahasa Indonesia");

    app.assert_database_has("users", json!({ "id": user.id, "locale": "id" }))
        .await;

    // A new device asking for English still gets the saved language.
    let user = User::find_or_fail(user.id).await?;
    app.get("/")
        .acting_as(&user)
        .header("accept-language", "en-US")
        .await
        .assert_inertia()
        .equals("locale", "id");

    Ok(())
}

#[laravel::test]
async fn guests_switch_language_for_the_session_only(app: Application) -> laravel::Result<()> {
    app.put("/locale")
        .from("/login")
        .form([("locale", "id")])
        .follow_redirects()
        .await
        .assert_inertia()
        .equals("locale", "id");

    Ok(())
}
