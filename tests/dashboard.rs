use app::models::{Issue, Priority, Project, ProjectMember, Role, Status, User};
use laravel::model::create;
use laravel::testing::prelude::*;

async fn join(project: &Project, user: &User, role: Role) -> laravel::Result<ProjectMember> {
    create!(ProjectMember {
        project_id: project.id,
        user_id: user.id,
        role,
    })
    .await
}

#[laravel::test]
async fn the_dashboard_lists_open_work_across_projects(app: Application) -> laravel::Result<()> {
    let crab = create!(Project::factory() { key: "CRAB" }).await?;
    let docs = create!(Project::factory() { key: "DOCS" }).await?;
    let me = User::factory().create().await?;
    join(&crab, &me, Role::Developer).await?;
    join(&docs, &me, Role::Manager).await?;

    create!(Issue::factory() { project: &crab, assignee_id: Some(me.id), number: 1, priority: Priority::Low }).await?;
    create!(Issue::factory() { project: &docs, assignee_id: Some(me.id), number: 7, priority: Priority::Urgent })
        .await?;
    create!(Issue::factory() { project: &crab, assignee_id: Some(me.id), number: 2, status: Status::Resolved }).await?;
    create!(Issue::factory() { project: &crab, reporter_id: me.id, number: 3, status: Status::Resolved }).await?;
    create!(Issue::factory() { project: &crab, reporter_id: me.id, number: 4, status: Status::Closed }).await?;
    create!(Issue::factory() { project: &crab, reporter_id: me.id, number: 5 }).await?;
    let idle = create!(Project::factory() { key: "IDLE" }).await?;
    join(&idle, &me, Role::Viewer).await?;

    app.get("/")
        .acting_as(&me)
        .await
        .assert_inertia()
        .component("Dashboard")
        .has_count("assigned", 2)
        .equals("assigned.0.reference", "DOCS-7")
        .equals("assigned.1.reference", "CRAB-1")
        .has_count("reported", 2)
        .equals("reported.0.reference", "CRAB-3")
        .equals("reported.1.reference", "CRAB-5")
        .equals("stats.toConfirm", 1)
        .equals("stats.projects", 3)
        .equals("projects.2.key", "IDLE");

    Ok(())
}

#[laravel::test]
async fn issues_from_projects_you_left_stay_off_the_dashboard(app: Application) -> laravel::Result<()> {
    let project = Project::factory().create().await?;
    let me = User::factory().create().await?;
    create!(Issue::factory() { project: &project, assignee_id: Some(me.id) }).await?;

    app.get("/")
        .acting_as(&me)
        .await
        .assert_inertia()
        .has_count("assigned", 0)
        .equals("stats.assigned", 0);

    Ok(())
}
