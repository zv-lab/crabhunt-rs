use app::models::{Announcement, User};
use laravel::model::create;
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
        .form([("writers", "admins")])
        .await
        .assert_status(403);

    Ok(())
}

#[laravel::test]
async fn a_plugin_installs_turns_off_and_uninstalls(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;

    app.get("/manage/plugins")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Manage/Plugins")
        .equals("plugins.0.key", "announcements")
        .equals("plugins.0.status", "available")
        .equals("plugins.0.settings.0.key", "writers")
        .equals("plugins.0.settings.0.kind", "select");
    app.get("/")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .equals("announcements", json!(null));

    app.post("/manage/plugins/announcements/installation")
        .acting_as(&admin)
        .from("/manage/plugins")
        .await
        .assert_redirect_to("/manage/plugins");
    app.get("/")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .has_count("announcements.banners", 0)
        .equals("announcements.writes", "all");

    app.delete("/manage/plugins/announcements/activation")
        .acting_as(&admin)
        .from("/manage/plugins")
        .await
        .assert_redirect_to("/manage/plugins");
    app.get("/")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .equals("announcements", json!(null));

    // Uninstalling takes what the plugin stored with it.
    create!(Announcement::factory() { title: "Left behind" }).await?;
    app.delete("/manage/plugins/announcements/installation")
        .acting_as(&admin)
        .from("/manage/plugins")
        .await
        .assert_redirect_to("/manage/plugins");
    app.assert_database_missing("plugins", json!({ "key": "announcements" }))
        .await;
    assert_eq!(Announcement::query().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn plugin_settings_and_actions_explain_what_is_wrong(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;

    app.put("/manage/plugins/announcements/settings")
        .acting_as(&admin)
        .from("/manage/plugins")
        .form([("writers", "admins")])
        .await
        .assert_redirect_to("/manage/plugins")
        .assert_invalid(&["plugin"]);

    app.post("/manage/plugins/announcements/installation")
        .acting_as(&admin)
        .await;
    app.put("/manage/plugins/announcements/settings")
        .acting_as(&admin)
        .from("/manage/plugins")
        .form([("writers", "everyone")])
        .await
        .assert_redirect_to("/manage/plugins")
        .assert_invalid(&["writers"]);

    app.post("/manage/plugins/nothing/installation")
        .acting_as(&admin)
        .await
        .assert_status(404);

    Ok(())
}
