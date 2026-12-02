use app::models::User;
use laravel::testing::prelude::*;

#[laravel::test]
async fn only_administrators_manage_plugins(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/manage/plugins").acting_as(&user).await.assert_status(403);
    app.post("/manage/plugins/announcements/installation")
        .acting_as(&user)
        .await
        .assert_status(403);
    app.put("/manage/plugins/announcements/settings")
        .acting_as(&user)
        .form([("message", "Hello")])
        .await
        .assert_status(403);

    Ok(())
}

#[laravel::test]
async fn an_installed_announcement_shows_on_every_page(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;

    app.get("/manage/plugins")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Manage/Plugins")
        .equals("plugins.0.key", "announcements")
        .equals("plugins.0.status", "available")
        .equals("plugins.0.settings.2.kind", "textarea")
        .equals("plugins.0.settings.3.kind", "datetime");

    app.post("/manage/plugins/announcements/installation")
        .acting_as(&admin)
        .from("/manage/plugins")
        .await
        .assert_redirect_to("/manage/plugins");
    // Without a message there is nothing to show yet.
    app.get("/")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .missing("plugins.announcements");

    app.put("/manage/plugins/announcements/settings")
        .acting_as(&admin)
        .from("/manage/plugins")
        .form([
            ("message", "Maintenance on Saturday from 22:00."),
            ("tone", "warning"),
            ("link_text", "Details"),
            ("link_url", "https://status.example.com"),
        ])
        .await
        .assert_redirect_to("/manage/plugins");

    app.get("/")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .equals("plugins.announcements.message", "Maintenance on Saturday from 22:00.")
        .equals("plugins.announcements.tone", "warning")
        .equals("plugins.announcements.link.url", "https://status.example.com")
        .equals("plugins.announcements.dismissible", false);

    app.delete("/manage/plugins/announcements/activation")
        .acting_as(&admin)
        .from("/manage/plugins")
        .await
        .assert_redirect_to("/manage/plugins");
    app.get("/")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .missing("plugins.announcements");

    app.delete("/manage/plugins/announcements/installation")
        .acting_as(&admin)
        .from("/manage/plugins")
        .await
        .assert_redirect_to("/manage/plugins");
    app.assert_database_missing("plugins", json!({ "key": "announcements" }))
        .await;

    Ok(())
}

#[laravel::test]
async fn plugin_settings_and_actions_explain_what_is_wrong(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;

    app.put("/manage/plugins/announcements/settings")
        .acting_as(&admin)
        .from("/manage/plugins")
        .form([("message", "Hi")])
        .await
        .assert_redirect_to("/manage/plugins")
        .assert_invalid(&["plugin"]);

    app.post("/manage/plugins/announcements/installation")
        .acting_as(&admin)
        .await;
    app.put("/manage/plugins/announcements/settings")
        .acting_as(&admin)
        .from("/manage/plugins")
        .form([("message", ""), ("tone", "loud"), ("link_url", "not a link")])
        .await
        .assert_redirect_to("/manage/plugins")
        .assert_invalid(&["message", "tone", "link_url"]);

    app.post("/manage/plugins/nothing/installation")
        .acting_as(&admin)
        .await
        .assert_status(404);

    Ok(())
}

#[laravel::test]
async fn scheduled_announcements_show_only_while_they_run(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    app.travel_to("2026-12-24T10:00:00Z".parse::<laravel::time::Timestamp>()?);
    app.post("/manage/plugins/announcements/installation")
        .acting_as(&admin)
        .await
        .assert_redirect();
    app.put("/manage/plugins/announcements/settings")
        .acting_as(&admin)
        .form([
            ("headline", "Planned maintenance"),
            ("message", "CrabHunt is read-only for an hour."),
            ("tone", "warning"),
            ("starts_at", "2026-12-24T19:00:00+07:00"),
            ("ends_at", "2026-12-24T20:00:00+07:00"),
        ])
        .await
        .assert_redirect();

    app.get("/")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .missing("plugins.announcements");

    app.travel_to("2026-12-24T12:30:00Z".parse::<laravel::time::Timestamp>()?);
    app.get("/")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .equals("plugins.announcements.headline", "Planned maintenance")
        .equals("plugins.announcements.ends_at", "2026-12-24T13:00:00Z");

    app.travel_to("2026-12-24T13:00:00Z".parse::<laravel::time::Timestamp>()?);
    app.get("/")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .missing("plugins.announcements");

    Ok(())
}
