use app::models::{Announcement, Project, ProjectMember, Role, Tone, User, Visibility};
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::Timestamp;

async fn turn_on(app: &Application) -> laravel::Result<User> {
    let admin = User::factory().admin().create().await?;
    app.post("/manage/plugins/announcements/installation")
        .acting_as(&admin)
        .await
        .assert_redirect();

    Ok(admin)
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

#[laravel::test]
async fn announcements_are_out_of_sight_while_the_plugin_is_off(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let announcement = Announcement::factory().create().await?;

    app.get("/manage/announcements")
        .acting_as(&admin)
        .await
        .assert_not_found();
    app.get("/announcements/create")
        .acting_as(&admin)
        .await
        .assert_not_found();
    app.post(format!("/announcements/{}/dismissal", announcement.id))
        .acting_as(&admin)
        .await
        .assert_not_found();

    Ok(())
}

#[laravel::test]
async fn an_administrator_announces_to_everyone(app: Application) -> laravel::Result<()> {
    let admin = turn_on(&app).await?;
    let someone = User::factory().create().await?;

    app.post("/announcements")
        .acting_as(&admin)
        .form([
            ("project_id", ""),
            ("title", "Planned maintenance"),
            ("message", "CrabHunt is **read-only** on Saturday from 22:00."),
            ("tone", "warning"),
            ("audience", ""),
            ("starts_at", ""),
            ("ends_at", ""),
            ("dismissible", "true"),
        ])
        .await
        .assert_redirect_to("/manage/announcements");

    app.get("/")
        .acting_as(&someone)
        .await
        .assert_inertia()
        .has_count("announcements.banners", 1)
        .equals("announcements.banners.0.title", "Planned maintenance")
        .equals("announcements.banners.0.tone", "warning")
        .equals("announcements.banners.0.project", json!(null))
        .equals("announcements.writes", json!(null));

    app.get("/manage/announcements")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Manage/Announcements")
        .equals("announcements.0.title", "Planned maintenance")
        .equals("announcements.0.phase", "live");
    app.get("/manage/announcements")
        .acting_as(&someone)
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn a_closed_announcement_stays_closed_for_whoever_closed_it(app: Application) -> laravel::Result<()> {
    turn_on(&app).await?;
    let closer = User::factory().create().await?;
    let other = User::factory().create().await?;
    let announcement = Announcement::factory().create().await?;
    let pinned = create!(Announcement::factory() { title: "Read this", dismissible: false }).await?;

    app.post(format!("/announcements/{}/dismissal", announcement.id))
        .from("/projects")
        .acting_as(&closer)
        .await
        .assert_redirect_to("/projects");
    app.post(format!("/announcements/{}/dismissal", pinned.id))
        .acting_as(&closer)
        .await
        .assert_forbidden();

    app.get("/")
        .acting_as(&closer)
        .await
        .assert_inertia()
        .has_count("announcements.banners", 1)
        .equals("announcements.banners.0.title", "Read this");
    app.get("/")
        .acting_as(&other)
        .await
        .assert_inertia()
        .has_count("announcements.banners", 2);

    Ok(())
}

#[laravel::test]
async fn announcements_reach_only_the_roles_they_are_meant_for(app: Application) -> laravel::Result<()> {
    turn_on(&app).await?;
    let crab = create!(Project::factory() { key: "CRAB" }).await?;
    let open = create!(Project::factory() { key: "OPEN", visibility: Visibility::Public }).await?;
    let reporter = member(&crab, Role::Reporter).await?;
    let developer = member(&crab, Role::Developer).await?;
    let outsider = User::factory().create().await?;

    create!(Announcement::factory() { project_id: Some(crab.id), title: "For CRAB developers", audience: Some(Role::Developer) })
        .await?;
    create!(Announcement::factory() { project_id: Some(open.id), title: "For OPEN" }).await?;
    create!(Announcement::factory() { title: "For managers anywhere", audience: Some(Role::Manager) }).await?;

    app.get("/")
        .acting_as(&developer)
        .await
        .assert_inertia()
        .has_count("announcements.banners", 2)
        .equals("announcements.banners.0.title", "For OPEN")
        .equals("announcements.banners.1.title", "For CRAB developers");
    // A public project's announcement reaches everyone who can see the project.
    for user in [&reporter, &outsider] {
        app.get("/")
            .acting_as(user)
            .await
            .assert_inertia()
            .has_count("announcements.banners", 1)
            .equals("announcements.banners.0.title", "For OPEN");
    }

    Ok(())
}

#[laravel::test]
async fn announcements_show_only_while_their_schedule_runs(app: Application) -> laravel::Result<()> {
    turn_on(&app).await?;
    let someone = User::factory().create().await?;
    app.travel_to("2026-12-24T10:00:00Z".parse::<Timestamp>()?);
    create!(Announcement::factory() {
        title: "Read-only for an hour",
        tone: Tone::Danger,
        starts_at: Some("2026-12-24T12:00:00Z".parse::<Timestamp>()?),
        ends_at: Some("2026-12-24T13:00:00Z".parse::<Timestamp>()?),
    })
    .await?;

    for (now, shown) in [
        ("2026-12-24T10:00:00Z", 0),
        ("2026-12-24T12:30:00Z", 1),
        ("2026-12-24T13:00:00Z", 0),
    ] {
        app.travel_to(now.parse::<Timestamp>()?);
        app.get("/")
            .acting_as(&someone)
            .await
            .assert_inertia()
            .has_count("announcements.banners", shown);
    }

    Ok(())
}

#[laravel::test]
async fn project_managers_announce_to_their_own_projects(app: Application) -> laravel::Result<()> {
    let admin = turn_on(&app).await?;
    let crab = create!(Project::factory() { key: "CRAB" }).await?;
    let other = create!(Project::factory() { key: "OTHER" }).await?;
    let manager = member(&crab, Role::Manager).await?;
    let developer = member(&crab, Role::Developer).await?;
    let form = |project_id: String| {
        vec![
            ("project_id", project_id),
            ("title", "Sprint review on Friday".to_string()),
            ("message", "Bring a demo.".to_string()),
            ("tone", "info".to_string()),
            ("dismissible", "true".to_string()),
        ]
    };

    app.get("/")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .equals("announcements.writes", "projects");
    app.get("/announcements/create?project=CRAB")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .component("Announcements/Create")
        .has_count("projects", 1)
        .equals("project_id", crab.id)
        .equals("everywhere", false);

    app.post("/announcements")
        .acting_as(&manager)
        .form(form(crab.id.to_string()))
        .await
        .assert_redirect_to("/projects/CRAB/announcements");
    app.post("/announcements")
        .acting_as(&manager)
        .form(form(other.id.to_string()))
        .await
        .assert_forbidden();
    app.post("/announcements")
        .acting_as(&manager)
        .form(form(String::new()))
        .await
        .assert_forbidden();
    app.post("/announcements")
        .acting_as(&developer)
        .form(form(crab.id.to_string()))
        .await
        .assert_forbidden();

    app.get("/projects/CRAB/announcements")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .component("Projects/Announcements")
        .equals("announcements.0.title", "Sprint review on Friday");
    app.get("/projects/CRAB/announcements")
        .acting_as(&developer)
        .await
        .assert_forbidden();

    // Kept to administrators, managers lose the pen.
    app.put("/manage/plugins/announcements/settings")
        .acting_as(&admin)
        .form([("writers", "admins")])
        .await
        .assert_redirect();
    app.post("/announcements")
        .acting_as(&manager)
        .form(form(crab.id.to_string()))
        .await
        .assert_forbidden();
    let announcement = Announcement::query().first_or_fail().await?;
    app.delete(format!("/announcements/{}", announcement.id))
        .acting_as(&manager)
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn announcements_are_edited_and_deleted_by_their_writers(app: Application) -> laravel::Result<()> {
    let admin = turn_on(&app).await?;
    let announcement = Announcement::factory().create().await?;
    let url = format!("/announcements/{}", announcement.id);

    app.get(format!("{url}/edit"))
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Announcements/Edit")
        .equals("announcement.id", announcement.id);

    app.put(&url)
        .acting_as(&admin)
        .form([
            ("title", "Moved to Sunday"),
            ("message", "Same time."),
            ("tone", "info"),
            ("starts_at", "2026-12-24T12:00:00Z"),
            ("ends_at", "2026-12-24T11:00:00Z"),
        ])
        .await
        .assert_invalid(&["ends_at"]);
    app.put(&url)
        .acting_as(&admin)
        .form([
            ("title", "Moved to Sunday"),
            ("message", "Same time."),
            ("tone", "info"),
        ])
        .await
        .assert_redirect_to("/manage/announcements");
    let saved = Announcement::find_or_fail(announcement.id).await?;
    assert_eq!(saved.title, "Moved to Sunday");
    assert!(!saved.dismissible);

    app.delete(&url)
        .from("/manage/announcements")
        .acting_as(&admin)
        .await
        .assert_redirect_to("/manage/announcements");
    assert_eq!(Announcement::query().count().await?, 0);

    Ok(())
}
