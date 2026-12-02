use app::models::{Issue, Project, ProjectMember, Role, Status, User};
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
async fn managers_can_add_registered_users(app: Application) -> laravel::Result<()> {
    let manager = User::factory().create().await?;
    let newcomer = create!(User::factory() { email: "ani@example.com" }).await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    join(&project, &manager, Role::Manager).await?;

    app.post("/projects/CRAB/members")
        .acting_as(&manager)
        .form([("email", "Ani@Example.com"), ("role", "developer")])
        .await
        .assert_redirect_to("/projects/CRAB/members");

    assert_eq!(project.role_of(&newcomer).await?, Some(Role::Developer));

    app.get("/projects/CRAB/members")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .has_count("members", 2)
        .equals("members.1.email", "ani@example.com")
        .has("members.1.joined_at");

    Ok(())
}

#[laravel::test]
async fn members_must_be_registered_and_not_already_in_the_project(app: Application) -> laravel::Result<()> {
    let manager = User::factory().create().await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    join(&project, &manager, Role::Manager).await?;

    for email in ["nobody@example.com", manager.email.as_str()] {
        app.post("/projects/CRAB/members")
            .acting_as(&manager)
            .from("/projects/CRAB")
            .form([("email", email), ("role", "viewer")])
            .await
            .assert_redirect_back_with_errors(&["email"]);
    }

    app.assert_database_count("project_members", 1).await;

    Ok(())
}

#[laravel::test]
async fn only_managers_can_manage_members(app: Application) -> laravel::Result<()> {
    let developer = User::factory().create().await?;
    let other = User::factory().create().await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let member = join(&project, &developer, Role::Developer).await?;

    app.post("/projects/CRAB/members")
        .acting_as(&developer)
        .form([("email", other.email.as_str()), ("role", "manager")])
        .await
        .assert_status(403);
    app.put(format!("/projects/CRAB/members/{}", member.id))
        .acting_as(&developer)
        .form([("role", "manager")])
        .await
        .assert_status(403);
    app.delete(format!("/projects/CRAB/members/{}", member.id))
        .acting_as(&developer)
        .await
        .assert_status(403);

    assert_eq!(project.role_of(&developer).await?, Some(Role::Developer));

    Ok(())
}

#[laravel::test]
async fn managers_can_change_roles_and_remove_members(app: Application) -> laravel::Result<()> {
    let manager = User::factory().create().await?;
    let reporter = User::factory().create().await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    join(&project, &manager, Role::Manager).await?;
    let member = join(&project, &reporter, Role::Reporter).await?;

    app.put(format!("/projects/CRAB/members/{}", member.id))
        .acting_as(&manager)
        .form([("role", "developer")])
        .await
        .assert_redirect_to("/projects/CRAB/members");
    assert_eq!(project.role_of(&reporter).await?, Some(Role::Developer));

    app.delete(format!("/projects/CRAB/members/{}", member.id))
        .acting_as(&manager)
        .await
        .assert_redirect_to("/projects/CRAB/members");
    assert_eq!(project.role_of(&reporter).await?, None);

    Ok(())
}

#[laravel::test]
async fn managers_who_leave_land_on_their_projects(app: Application) -> laravel::Result<()> {
    let manager = User::factory().create().await?;
    let other = User::factory().create().await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let member = join(&project, &manager, Role::Manager).await?;
    join(&project, &other, Role::Manager).await?;

    app.delete(format!("/projects/CRAB/members/{}", member.id))
        .acting_as(&manager)
        .await
        .assert_redirect_to("/projects");
    assert_eq!(project.role_of(&manager).await?, None);

    Ok(())
}

#[laravel::test]
async fn a_project_keeps_at_least_one_manager(app: Application) -> laravel::Result<()> {
    let manager = User::factory().create().await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let member = join(&project, &manager, Role::Manager).await?;
    let url = format!("/projects/CRAB/members/{}", member.id);

    app.put(&url)
        .acting_as(&manager)
        .from("/projects/CRAB")
        .form([("role", "developer")])
        .await
        .assert_redirect_back_with_errors(&["role"]);
    app.delete(&url)
        .acting_as(&manager)
        .from("/projects/CRAB")
        .await
        .assert_redirect_back_with_errors(&["member"]);

    assert_eq!(project.role_of(&manager).await?, Some(Role::Manager));

    Ok(())
}

#[laravel::test]
async fn members_of_another_project_cannot_be_changed_through_this_one(app: Application) -> laravel::Result<()> {
    let manager = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let other = create!(Project::factory() { key: "OTHER" }).await?;
    join(&project, &manager, Role::Manager).await?;
    let foreign = join(&other, &stranger, Role::Manager).await?;

    app.delete(format!("/projects/CRAB/members/{}", foreign.id))
        .acting_as(&manager)
        .await
        .assert_not_found();

    assert_eq!(other.role_of(&stranger).await?, Some(Role::Manager));

    Ok(())
}

#[laravel::test]
async fn the_list_shows_open_work_and_offers_people_to_add(app: Application) -> laravel::Result<()> {
    let manager = create!(User::factory() { name: "Mira" }).await?;
    let developer = create!(User::factory() { name: "Dani" }).await?;
    create!(User::factory() { name: "Budi", email: "budi@example.com" }).await?;
    create!(User::factory().disabled() { name: "Gone" }).await?;
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    join(&project, &manager, Role::Manager).await?;
    join(&project, &developer, Role::Developer).await?;

    create!(Issue::factory() { project_id: project.id, number: 1, reporter_id: manager.id, assignee_id: Some(developer.id) }).await?;
    create!(Issue::factory() {
        project_id: project.id,
        number: 2,
        reporter_id: manager.id,
        assignee_id: Some(developer.id),
        status: Status::InProgress,
    })
    .await?;
    create!(Issue::factory() {
        project_id: project.id,
        number: 3,
        reporter_id: manager.id,
        assignee_id: Some(developer.id),
        status: Status::Closed,
    })
    .await?;

    app.get("/projects/CRAB/members")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .equals("members.0.open_issues", 0)
        .equals("members.1.name", "Dani")
        .equals("members.1.open_issues", 2)
        .has_count("candidates", 1)
        .equals("candidates.0.email", "budi@example.com");

    app.get("/projects/CRAB/members")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .has_count("candidates", 0);

    Ok(())
}
