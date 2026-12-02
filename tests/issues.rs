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

async fn member(project: &Project, role: Role) -> laravel::Result<User> {
    let user = User::factory().create().await?;
    join(project, &user, role).await?;

    Ok(user)
}

fn report(title: &str, assignee: &str) -> [(&'static str, String); 6] {
    [
        ("title", title.to_string()),
        ("description", String::new()),
        ("category", "bug".into()),
        ("priority", "high".into()),
        ("severity", "major".into()),
        ("assignee_id", assignee.to_string()),
    ]
}

#[laravel::test]
async fn issues_are_numbered_per_project(app: Application) -> laravel::Result<()> {
    let crab = create!(Project::factory() { key: "CRAB" }).await?;
    let docs = create!(Project::factory() { key: "DOCS" }).await?;
    let reporter = member(&crab, Role::Reporter).await?;
    join(&docs, &reporter, Role::Reporter).await?;

    for (project, number) in [("CRAB", 1), ("CRAB", 2), ("DOCS", 1)] {
        app.post(format!("/projects/{project}/issues"))
            .acting_as(&reporter)
            .form(report("Login button does nothing", ""))
            .await
            .assert_redirect_to(format!("/projects/{project}/issues/{number}"));
    }

    let issue = Issue::first_where(Issue::project_id.eq(crab.id) & Issue::number.eq(2))
        .await?
        .expect("the second CRAB issue exists");
    assert_eq!(issue.reporter_id, reporter.id);
    assert_eq!(issue.assignee_id, None);
    assert_eq!(issue.status, Status::New);

    Ok(())
}

#[laravel::test]
async fn viewers_cannot_report_issues(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let viewer = member(&project, Role::Viewer).await?;

    app.get("/projects/CRAB/issues/create")
        .acting_as(&viewer)
        .await
        .assert_status(403);
    app.post("/projects/CRAB/issues")
        .acting_as(&viewer)
        .form(report("Typo", ""))
        .await
        .assert_status(403);

    app.assert_database_count("issues", 0).await;

    Ok(())
}

#[laravel::test]
async fn only_developers_of_the_project_can_be_assigned(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = member(&project, Role::Reporter).await?;
    let developer = member(&project, Role::Developer).await?;
    let outsider = User::factory().create().await?;

    for assignee in [&reporter, &outsider] {
        app.post("/projects/CRAB/issues")
            .acting_as(&reporter)
            .from("/projects/CRAB/issues/create")
            .form(report("Crash on save", &assignee.id.to_string()))
            .await
            .assert_redirect_back_with_errors(&["assignee_id"]);
    }

    app.post("/projects/CRAB/issues")
        .acting_as(&reporter)
        .form(report("Crash on save", &developer.id.to_string()))
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    app.assert_database_has("issues", json!({ "number": 1, "assignee_id": developer.id }))
        .await;

    Ok(())
}

#[laravel::test]
async fn issue_numbers_only_resolve_within_their_project(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let open = create!(Project::factory().public() { key: "OPEN" }).await?;
    let secret = create!(Project::factory() { key: "SECRET" }).await?;
    create!(Issue::factory() { project_id: secret.id, number: 1 }).await?;
    create!(Issue::factory() { project_id: open.id, number: 7 }).await?;

    app.get("/projects/SECRET/issues/1")
        .acting_as(&user)
        .await
        .assert_not_found();
    app.get("/projects/OPEN/issues/1")
        .acting_as(&user)
        .await
        .assert_not_found();
    app.get("/projects/OPEN/issues/7")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Issues/Show")
        .equals("issue.reference", "OPEN-7")
        .equals("can.update", false);

    Ok(())
}

#[laravel::test]
async fn reporters_can_only_edit_their_own_issues(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let author = member(&project, Role::Reporter).await?;
    let other = member(&project, Role::Reporter).await?;
    let developer = member(&project, Role::Developer).await?;
    create!(Issue::factory() { project_id: project.id, reporter_id: author.id, number: 1 }).await?;

    let form = |title: &str| {
        let mut fields = report(title, "").to_vec();
        // Status moves only through the workflow, so the edit form ignores it.
        fields.push(("status", "closed".into()));
        fields
    };

    app.put("/projects/CRAB/issues/1")
        .acting_as(&other)
        .form(form("Hijacked"))
        .await
        .assert_status(403);

    for (user, title) in [(&author, "Clearer title"), (&developer, "Triaged")] {
        app.put("/projects/CRAB/issues/1")
            .acting_as(user)
            .form(form(title))
            .await
            .assert_redirect_to("/projects/CRAB/issues/1");
    }

    app.assert_database_has("issues", json!({ "number": 1, "title": "Triaged", "status": "new" }))
        .await;

    Ok(())
}

#[laravel::test]
async fn only_managers_can_delete_issues(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    let manager = member(&project, Role::Manager).await?;
    create!(Issue::factory() { project_id: project.id, number: 1 }).await?;

    app.delete("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .await
        .assert_status(403);
    app.delete("/projects/CRAB/issues/1")
        .acting_as(&manager)
        .await
        .assert_redirect_to("/projects/CRAB");

    app.assert_database_count("issues", 0).await;

    Ok(())
}

#[laravel::test]
async fn the_project_page_counts_and_filters_issues(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    let issue = |number: i32, title: &'static str, status: Status| create!(Issue::factory() { project_id: project.id, number, title, status });
    issue(1, "Login is slow", Status::New).await?;
    issue(2, "Logout keeps the session", Status::InProgress).await?;
    issue(3, "Avatar is blurry", Status::Resolved).await?;
    let mut mine = issue(4, "Search ignores case", Status::Closed).await?;
    laravel::model::update!(mine {
        assignee_id: Some(developer.id)
    })
    .await?;

    let page = |query: &str| app.get(format!("/projects/CRAB{query}")).acting_as(&developer);

    page("")
        .await
        .assert_inertia()
        .component("Projects/Show")
        .equals(
            "stats",
            json!({ "total": 4, "mine": 1, "new": 1, "inProgress": 1, "resolved": 1, "closed": 1 }),
        )
        .has_count("issues.data", 4)
        .equals("issues.data.0.reference", "CRAB-4")
        .equals("issues.data.0.assignee", developer.name.as_str());

    page("?status=in_progress")
        .await
        .assert_inertia()
        .has_count("issues.data", 1)
        .equals("issues.data.0.number", 2);
    page("?q=log").await.assert_inertia().has_count("issues.data", 2);
    page("?q=crab-3")
        .await
        .assert_inertia()
        .has_count("issues.data", 1)
        .equals("issues.data.0.number", 3);
    page("?mine=true")
        .await
        .assert_inertia()
        .has_count("issues.data", 1)
        .equals("issues.data.0.number", 4);
    page("?status=bogus")
        .await
        .assert_inertia()
        .has_count("issues.data", 4)
        .equals("filters.status", json!(null));

    Ok(())
}

#[laravel::test]
async fn edits_are_recorded_field_by_field(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    create!(Issue::factory() {
        project_id: project.id,
        number: 1,
        title: "Crash on save",
        description: None::<String>,
    })
    .await?;

    let mut form = report("Crash on save", &developer.id.to_string()).to_vec();
    form.retain(|(field, _)| *field != "priority");
    form.push(("priority", "urgent".into()));

    app.put("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .form(form.clone())
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    // Saving the same values again records nothing new.
    app.put("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .form(form)
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    app.get("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .has_count("activity", 3)
        .equals("activity.0.field", "priority")
        .equals("activity.0.old", "normal")
        .equals("activity.0.new", "urgent")
        .equals("activity.1.field", "severity")
        .equals("activity.2.field", "assignee")
        .equals("activity.2.old", json!(null))
        .equals("activity.2.new", developer.name.as_str());

    Ok(())
}

#[laravel::test]
async fn long_issue_lists_are_paged_and_keep_their_filters(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    Issue::factory()
        .count(25)
        .for_(Issue::project, &project)
        .sequence(|issue, _, index| issue.number(index as i32 + 1))
        .create()
        .await?;

    app.get("/projects/CRAB")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .has_count("issues.data", 20)
        .equals("issues.total", 25)
        .equals("issues.data.0.number", 25);

    app.get("/projects/CRAB?page=2&status=new")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .has_count("issues.data", 5)
        .equals("issues.data.4.number", 1)
        .satisfies("issues.prev_page_url", |url: String| {
            url.ends_with("/projects/CRAB?status=new&page=1")
        });

    Ok(())
}

#[laravel::test]
async fn the_assignee_can_change_from_the_issue_page(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let developer = member(&project, Role::Developer).await?;
    let viewer = member(&project, Role::Viewer).await?;
    create!(Issue::factory() { project_id: project.id, number: 1 }).await?;

    app.put("/projects/CRAB/issues/1/assignee")
        .acting_as(&viewer)
        .form([("assignee_id", developer.id.to_string())])
        .await
        .assert_status(403);

    app.put("/projects/CRAB/issues/1/assignee")
        .acting_as(&developer)
        .from("/projects/CRAB/issues/1")
        .form([("assignee_id", viewer.id.to_string())])
        .await
        .assert_redirect_back_with_errors(&["assignee_id"]);

    app.put("/projects/CRAB/issues/1/assignee")
        .acting_as(&developer)
        .form([("assignee_id", developer.id.to_string())])
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");
    app.assert_database_has("issues", json!({ "number": 1, "assignee_id": developer.id }))
        .await;

    app.put("/projects/CRAB/issues/1/assignee")
        .acting_as(&developer)
        .form([("assignee_id", "")])
        .await
        .assert_redirect_to("/projects/CRAB/issues/1");

    app.get("/projects/CRAB/issues/1")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("issue.assignee_id", json!(null))
        .has_count("assignees", 1)
        .has_count("activity", 2)
        .equals("activity.0.new", developer.name.as_str())
        .equals("activity.1.new", json!(null));

    app.get("/projects/CRAB/issues/1")
        .acting_as(&viewer)
        .await
        .assert_inertia()
        .has_count("assignees", 0);

    Ok(())
}

#[laravel::test]
async fn an_issue_links_to_its_neighbours_in_the_project(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let other = Project::factory().create().await?;
    let developer = member(&project, Role::Developer).await?;
    for number in [1, 2, 5] {
        create!(Issue::factory() { project_id: project.id, number, title: format!("Issue {number}") }).await?;
    }
    create!(Issue::factory() { project_id: other.id, number: 3 }).await?;

    app.get("/projects/CRAB/issues/2")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("neighbours.previous.number", 1)
        .equals("neighbours.next.number", 5)
        .equals("neighbours.next.title", "Issue 5");

    app.get("/projects/CRAB/issues/5")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .equals("neighbours.previous.number", 2)
        .equals("neighbours.next", json!(null));

    Ok(())
}
