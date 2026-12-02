use app::models::{Issue, Priority, Project, Status, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn only_administrators_see_the_overview(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/manage").acting_as(&user).await.assert_status(403);

    Ok(())
}

#[laravel::test]
async fn the_overview_counts_accounts_issues_and_projects(app: Application) -> laravel::Result<()> {
    let admin = create!(User::factory().admin() { name: "Ada" }).await?;
    let developer = create!(User::factory() { name: "Budi" }).await?;
    create!(User::factory().disabled() { name: "Cici" }).await?;
    let project = Project::factory().create().await?;
    create!(Issue::factory() { project: &project, reporter_id: admin.id, status: Status::New, priority: Priority::Urgent }).await?;
    create!(Issue::factory() {
        project: &project,
        reporter_id: admin.id,
        status: Status::InProgress,
        assignee_id: Some(developer.id),
    })
    .await?;
    create!(Issue::factory() { project: &project, reporter_id: admin.id, status: Status::Closed }).await?;

    app.get("/manage")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Manage/Overview")
        .equals("accounts.active", 2)
        .equals("accounts.admins", 1)
        .equals("accounts.disabled", 1)
        .equals("issues.new", 1)
        .equals("issues.in_progress", 1)
        .equals("issues.closed", 1)
        .equals("issues.recent", 3)
        .equals("issues.unassigned", 1)
        .equals("issues.urgent", 1)
        .equals("project_total", 1)
        .equals("projects.0.open_issues", 2)
        .has_count("newest", 3);

    Ok(())
}
