use app::models::{Issue, Project, ProjectMember, Role, Status, User, Visibility};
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
async fn guests_cannot_see_projects(app: Application) {
    app.get("/projects").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn the_list_shows_public_projects_and_the_users_own(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(Project::factory().public() { key: "OPEN", name: "A public one" }).await?;
    let own = create!(Project::factory() { key: "MINE", name: "B private one" }).await?;
    create!(Project::factory() { key: "SECRET", name: "C someone else's" }).await?;
    join(&own, &user, Role::Viewer).await?;
    create!(Issue::factory() { project: &own, number: 1 }).await?;
    create!(Issue::factory() { project: &own, number: 2, status: Status::InProgress }).await?;
    create!(Issue::factory() { project: &own, number: 3, status: Status::Closed }).await?;

    app.get("/projects")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Projects/Index")
        .has_count("projects", 2)
        .equals("projects.0.key", "OPEN")
        .equals("projects.1.key", "MINE")
        .equals("projects.0.open_issues", 0)
        .equals("projects.1.open_issues", 2)
        .equals("projects.1.done_issues", 1)
        .equals("projects.0.last_activity", serde_json::Value::Null)
        .has("projects.1.last_activity");

    Ok(())
}

#[laravel::test]
async fn creating_a_project_makes_the_user_its_manager(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/projects")
        .acting_as(&user)
        .form([("key", "crab"), ("name", "CrabHunt"), ("visibility", "public")])
        .await
        .assert_redirect_to("/projects/CRAB");

    let project = Project::first_where(Project::key.eq("CRAB"))
        .await?
        .expect("project was created");
    assert_eq!(project.visibility, Visibility::Public);
    assert_eq!(project.role_of(&user).await?, Some(Role::Manager));

    Ok(())
}

#[laravel::test]
async fn project_keys_are_short_unique_codes(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(Project::factory() { key: "CRAB" }).await?;

    for key in ["crab", "C", "WITH SPACE", "TOOLONGFORAKEY"] {
        app.post("/projects")
            .acting_as(&user)
            .from("/projects/create")
            .form([("key", key), ("name", "Another"), ("visibility", "private")])
            .await
            .assert_redirect_back_with_errors(&["key"]);
    }

    app.assert_database_count("projects", 1).await;

    Ok(())
}

#[laravel::test]
async fn a_project_links_to_its_repository(app: Application) -> laravel::Result<()> {
    let manager = User::factory().create().await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    join(&project, &manager, Role::Manager).await?;
    let form = |url| [("name", "CrabHunt"), ("visibility", "private"), ("repository_url", url)];

    app.put("/projects/CRAB")
        .acting_as(&manager)
        .form(form("https://gitlab.com/crabs/crabhunt"))
        .await
        .assert_redirect_to("/projects/CRAB/edit");
    app.get("/projects/CRAB")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .equals("project.repository_url", "https://gitlab.com/crabs/crabhunt");

    app.put("/projects/CRAB")
        .acting_as(&manager)
        .from("/projects/CRAB/edit")
        .form(form("not a link"))
        .await
        .assert_redirect_back_with_errors(&["repository_url"]);

    app.put("/projects/CRAB")
        .acting_as(&manager)
        .form(form(""))
        .await
        .assert_redirect_to("/projects/CRAB/edit");
    app.assert_database_has("projects", json!({ "id": project.id, "repository_url": null }))
        .await;

    Ok(())
}

#[laravel::test]
async fn private_projects_are_hidden_from_non_members(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let private = create!(Project::factory() { key: "SECRET" }).await?;
    create!(Project::factory().public() { key: "OPEN" }).await?;

    app.get("/projects/SECRET").acting_as(&user).await.assert_not_found();
    app.get("/projects/OPEN")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Projects/Show")
        .equals("role", json!(null))
        .equals("can.update", false)
        .equals("can.report", false);

    join(&private, &user, Role::Reporter).await?;
    app.get("/projects/SECRET")
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("role", "reporter")
        .equals("can.report", true)
        .has_count("members", 1);

    Ok(())
}

#[laravel::test]
async fn only_managers_can_edit_a_project(app: Application) -> laravel::Result<()> {
    let developer = User::factory().create().await?;
    let manager = User::factory().create().await?;
    let project = create!(Project::factory() { key: "CRAB", name: "Old name" }).await?;
    join(&project, &developer, Role::Developer).await?;
    join(&project, &manager, Role::Manager).await?;

    let form = [("key", "HACK"), ("name", "New name"), ("visibility", "public")];

    app.get("/projects/CRAB/edit")
        .acting_as(&developer)
        .await
        .assert_status(403);
    app.put("/projects/CRAB")
        .acting_as(&developer)
        .form(form)
        .await
        .assert_status(403);

    app.put("/projects/CRAB")
        .acting_as(&manager)
        .form(form)
        .await
        .assert_redirect_to("/projects/CRAB/edit");

    app.assert_database_has(
        "projects",
        json!({ "id": project.id, "key": "CRAB", "name": "New name", "visibility": "public" }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn only_managers_can_delete_a_project(app: Application) -> laravel::Result<()> {
    let developer = User::factory().create().await?;
    let manager = User::factory().create().await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    join(&project, &developer, Role::Developer).await?;
    join(&project, &manager, Role::Manager).await?;

    app.delete("/projects/CRAB")
        .acting_as(&developer)
        .await
        .assert_status(403);

    app.delete("/projects/CRAB")
        .acting_as(&manager)
        .await
        .assert_redirect_to("/projects");

    app.assert_database_missing("projects", json!({ "id": project.id }))
        .await;
    app.assert_database_count("project_members", 0).await;

    Ok(())
}

#[laravel::test]
async fn the_project_page_counts_issues_by_status(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    join(&project, &user, Role::Developer).await?;
    create!(Issue::factory() { project: &project, number: 1 }).await?;
    create!(Issue::factory() { project: &project, number: 2, assignee_id: Some(user.id), status: Status::InProgress })
        .await?;
    create!(Issue::factory() { project: &project, number: 3, status: Status::Resolved }).await?;
    create!(Issue::factory() { project: &project, number: 4, status: Status::Closed }).await?;

    app.get("/projects/CRAB")
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("stats.total", 4)
        .equals("stats.mine", 1)
        .equals("stats.new", 1)
        .equals("stats.inProgress", 1)
        .equals("stats.resolved", 1)
        .equals("stats.closed", 1);

    Ok(())
}
