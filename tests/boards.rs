use app::models::{Issue, Priority, Project, ProjectMember, Role, Status, User, Visibility};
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

async fn issue(project: &Project, reporter: &User, number: i32, status: Status) -> laravel::Result<Issue> {
    create!(Issue::factory() {
        project_id: project.id,
        reporter_id: reporter.id,
        number,
        status,
    })
    .await
}

#[laravel::test]
async fn the_board_has_a_column_for_each_status_with_the_most_pressing_issues_first(
    app: Application,
) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    issue(&project, &developer, 1, Status::New).await?;
    create!(Issue::factory() {
        project_id: project.id,
        reporter_id: developer.id,
        number: 2,
        status: Status::New,
        priority: Priority::Urgent,
    })
    .await?;
    issue(&project, &developer, 3, Status::InProgress).await?;
    issue(&project, &developer, 4, Status::Resolved).await?;

    app.get("/projects/CRAB/board")
        .acting_as(&developer)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Projects/Board")
        .has_count("columns", 4)
        .equals("columns.0.status", "new")
        .equals("columns.0.total", 2)
        .equals("columns.0.cards.0.reference", "CRAB-2")
        .equals("columns.0.cards.1.reference", "CRAB-1")
        .equals("columns.1.status", "in_progress")
        .has_count("columns.1.cards", 1)
        .equals("columns.3.status", "closed")
        .has_count("columns.3.cards", 0);

    Ok(())
}

#[laravel::test]
async fn cards_offer_only_the_moves_the_viewer_may_make(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB", visibility: Visibility::Public }).await?;
    let reporter = member(&project, Role::Reporter).await?;
    let developer = member(&project, Role::Developer).await?;
    let stranger = User::factory().create().await?;
    issue(&project, &reporter, 1, Status::Resolved).await?;

    // Developers can send a fix back for more work; the reporter confirms it or sends it back.
    app.get("/projects/CRAB/board")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("columns.2.cards.0.moves", json!(["in_progress"]));
    app.get("/projects/CRAB/board")
        .acting_as(&reporter)
        .await
        .assert_inertia()
        .equals("columns.2.cards.0.moves", json!(["closed", "in_progress"]));

    // Anyone may look at a public project's board, but only its members move cards.
    app.get("/projects/CRAB/board")
        .acting_as(&stranger)
        .await
        .assert_inertia()
        .equals("columns.2.cards.0.moves", json!([]));

    Ok(())
}

#[laravel::test]
async fn the_board_narrows_down_like_the_issue_list(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    create!(Issue::factory() {
        project_id: project.id,
        reporter_id: developer.id,
        assignee_id: Some(developer.id),
        number: 1,
        title: "Login button does nothing",
    })
    .await?;
    create!(Issue::factory() {
        project_id: project.id,
        reporter_id: developer.id,
        number: 2,
        title: "Export drops the last row",
    })
    .await?;

    app.get("/projects/CRAB/board?mine=true")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("counts.all", 2)
        .equals("counts.mine", 1)
        .equals("columns.0.total", 1)
        .equals("columns.0.cards.0.reference", "CRAB-1");
    app.get("/projects/CRAB/board?q=export")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("columns.0.cards.0.reference", "CRAB-2");
    app.get("/projects/CRAB/board?q=CRAB-1")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("columns.0.total", 1)
        .equals("columns.0.cards.0.reference", "CRAB-1");

    Ok(())
}

#[laravel::test]
async fn the_closed_column_keeps_to_the_latest_issues(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    for number in 1..=25 {
        issue(&project, &developer, number, Status::Closed).await?;
    }

    app.get("/projects/CRAB/board")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("columns.3.total", 25)
        .has_count("columns.3.cards", 20);

    Ok(())
}

#[laravel::test]
async fn moving_a_card_returns_to_the_board(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    let card = issue(&project, &developer, 1, Status::New).await?;

    app.post("/projects/CRAB/issues/1/status-changes")
        .from("/projects/CRAB/board")
        .acting_as(&developer)
        .form([("status", "in_progress")])
        .await
        .assert_redirect_to("/projects/CRAB/board");

    assert_eq!(Issue::find_or_fail(card.id).await?.status, Status::InProgress);

    Ok(())
}

#[laravel::test]
async fn outsiders_cannot_see_a_private_board(app: Application) -> laravel::Result<()> {
    create!(Project::factory() { key: "CRAB" }).await?;
    let outsider = User::factory().create().await?;

    app.get("/projects/CRAB/board")
        .acting_as(&outsider)
        .await
        .assert_not_found();

    Ok(())
}
