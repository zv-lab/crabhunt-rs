use app::models::{Issue, Project, ProjectMember, Role, Status, StatusChange, User};
use laravel::model::create;
use laravel::testing::prelude::*;

struct Team {
    project: Project,
    reporter: User,
    developer: User,
    manager: User,
}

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

async fn team() -> laravel::Result<Team> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;

    Ok(Team {
        reporter: member(&project, Role::Reporter).await?,
        developer: member(&project, Role::Developer).await?,
        manager: member(&project, Role::Manager).await?,
        project,
    })
}

async fn issue(team: &Team, status: Status) -> laravel::Result<Issue> {
    create!(Issue::factory() {
        project_id: team.project.id,
        reporter_id: team.reporter.id,
        number: 1,
        status,
    })
    .await
}

async fn status_of(issue: &Issue) -> laravel::Result<Status> {
    Ok(Issue::find_or_fail(issue.id).await?.status)
}

const URL: &str = "/projects/CRAB/issues/1/status-changes";
const ISSUE: &str = "/projects/CRAB/issues/1";

#[laravel::test]
async fn an_issue_moves_through_the_workflow_and_keeps_its_history(app: Application) -> laravel::Result<()> {
    let team = team().await?;
    let issue = issue(&team, Status::New).await?;

    for (user, status) in [
        (&team.developer, "in_progress"),
        (&team.developer, "resolved"),
        (&team.reporter, "closed"),
    ] {
        app.post(URL)
            .from(ISSUE)
            .acting_as(user)
            .form([("status", status), ("note", "")])
            .await
            .assert_redirect_to("/projects/CRAB/issues/1");
    }

    assert_eq!(status_of(&issue).await?, Status::Closed);

    app.get("/projects/CRAB/issues/1")
        .acting_as(&team.reporter)
        .await
        .assert_inertia()
        .has_count("activity", 3)
        .equals("activity.0.type", "status")
        .equals("activity.0.from", "new")
        .equals("activity.0.to", "in_progress")
        .equals("activity.0.user", team.developer.name.as_str())
        .equals("activity.2.to", "closed")
        .equals("moves", json!(["new"]));

    Ok(())
}

#[laravel::test]
async fn reporters_cannot_start_or_resolve_work(app: Application) -> laravel::Result<()> {
    let team = team().await?;
    let issue = issue(&team, Status::New).await?;

    app.post(URL)
        .from(ISSUE)
        .acting_as(&team.reporter)
        .form([("status", "in_progress")])
        .await
        .assert_status(403);

    assert_eq!(status_of(&issue).await?, Status::New);
    app.assert_database_count("status_changes", 0).await;

    Ok(())
}

#[laravel::test]
async fn only_the_reporter_or_a_manager_confirms_a_fix(app: Application) -> laravel::Result<()> {
    let team = team().await?;
    let issue = issue(&team, Status::Resolved).await?;

    app.post(URL)
        .from(ISSUE)
        .acting_as(&team.developer)
        .form([("status", "closed")])
        .await
        .assert_status(403);

    app.post(URL)
        .from(ISSUE)
        .acting_as(&team.manager)
        .form([("status", "closed")])
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    assert_eq!(status_of(&issue).await?, Status::Closed);

    Ok(())
}

#[laravel::test]
async fn statuses_cannot_be_skipped(app: Application) -> laravel::Result<()> {
    let team = team().await?;
    let issue = issue(&team, Status::New).await?;

    app.post(URL)
        .from(ISSUE)
        .acting_as(&team.manager)
        .from("/projects/CRAB/issues/1")
        .form([("status", "resolved")])
        .await
        .assert_redirect_back_with_errors(&["status"]);

    assert_eq!(status_of(&issue).await?, Status::New);

    Ok(())
}

#[laravel::test]
async fn reopening_needs_a_reason(app: Application) -> laravel::Result<()> {
    let team = team().await?;
    let issue = issue(&team, Status::Resolved).await?;

    app.post(URL)
        .from(ISSUE)
        .acting_as(&team.reporter)
        .from("/projects/CRAB/issues/1")
        .form([("status", "in_progress"), ("note", "  ")])
        .await
        .assert_redirect_back_with_errors(&["note"]);

    app.post(URL)
        .from(ISSUE)
        .acting_as(&team.reporter)
        .form([("status", "in_progress"), ("note", "Still broken on Safari.")])
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    assert_eq!(status_of(&issue).await?, Status::InProgress);
    let change = StatusChange::first_where(StatusChange::issue_id.eq(issue.id))
        .await?
        .expect("the reopening was recorded");
    assert_eq!(change.note.as_deref(), Some("Still broken on Safari."));
    assert_eq!(change.user_id, Some(team.reporter.id));

    Ok(())
}

#[laravel::test]
async fn outsiders_cannot_see_or_move_private_issues(app: Application) -> laravel::Result<()> {
    let team = team().await?;
    let outsider = User::factory().create().await?;
    issue(&team, Status::New).await?;

    app.post(URL)
        .from(ISSUE)
        .acting_as(&outsider)
        .form([("status", "in_progress")])
        .await
        .assert_not_found();

    Ok(())
}
