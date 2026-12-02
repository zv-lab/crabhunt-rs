use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};

use app::models::{Site, User};
use laravel::testing::prelude::*;
use web_installer::Installer;

/// An application that isn't installed yet, with the wizard's files in a directory of its own.
fn uninstalled() -> Application {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
    let directory = std::env::temp_dir().join(format!(
        "crabhunt-install-{}-{}",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::Relaxed)
    ));
    let _ = std::fs::remove_dir_all(&directory);
    std::fs::create_dir_all(&directory).unwrap();
    std::fs::write(directory.join(".env"), "APP_NAME=CrabHunt\n").unwrap();

    let path = |name: &str| directory.join(name).to_string_lossy().into_owned();
    let (storage, env_file): (PathBuf, PathBuf) = (path("installer").into(), path(".env").into());

    app::testing::configure()
        .with_envs([
            ("INSTALLER_ENABLED", "true"),
            ("INSTALLER_STORAGE", storage.to_str().unwrap()),
            ("INSTALLER_ENV_FILE", env_file.to_str().unwrap()),
        ])
        .create()
}

async fn token() -> laravel::Result<String> {
    Ok(laravel::resolve::<Installer>().await?.setup_token()?)
}

#[laravel::test(app = uninstalled)]
async fn every_page_leads_to_the_wizard_until_setup_finishes(app: Application) {
    app.get("/login").await.assert_redirect_to("/install");
    app.get("/install")
        .await
        .assert_ok()
        .assert_see("Set up CrabHunt")
        .assert_see("Setup token");
    app.get("/up").await.assert_ok();
}

#[laravel::test(app = uninstalled)]
async fn the_wizard_needs_the_setup_token(app: Application) -> laravel::Result<()> {
    app.post("/install")
        .form([("token", "WRONG-TOKEN")])
        .await
        .assert_unprocessable()
        .assert_see("That setup token doesn't match.");

    app.get("/install/site").await.assert_redirect_to("/install");

    app.post("/install")
        .form([("token", token().await?.to_lowercase().as_str())])
        .await
        .assert_redirect_to("/install/site");

    Ok(())
}

#[laravel::test(app = uninstalled)]
async fn steps_open_in_order(app: Application) -> laravel::Result<()> {
    app.get("/install/account")
        .cookie("installer_token", &token().await?)
        .await
        .assert_redirect_to("/install/site");

    Ok(())
}

#[laravel::test(app = uninstalled)]
async fn setup_names_the_site_creates_the_first_account_and_closes_for_good(app: Application) -> laravel::Result<()> {
    let token = token().await?;

    app.get("/install/site")
        .cookie("installer_token", &token)
        .await
        .assert_ok()
        .assert_see("Step 4 of 5")
        .assert_see("Site name");

    app.post("/install/site")
        .cookie("installer_token", &token)
        .form([("name", "Acme Bugs"), ("locale", "id")])
        .await
        .assert_redirect_to("/install/account");

    let site = Site::current().await?.expect("the site is saved");
    assert_eq!(site.name, "Acme Bugs");

    app.post("/install/account")
        .cookie("installer_token", &token)
        .form([
            ("name", "Ada"),
            ("email", "ada@example.test"),
            ("password", "correct horse battery"),
            ("password_confirmation", "something else"),
        ])
        .await
        .assert_unprocessable();
    assert!(!User::query().exists().await?);

    app.post("/install/account")
        .cookie("installer_token", &token)
        .header("accept-language", "id")
        .form([
            ("name", "Ada"),
            ("email", "Ada@Example.test"),
            ("password", "correct horse battery"),
            ("password_confirmation", "correct horse battery"),
        ])
        .await
        .assert_redirect_to("/install/finish");

    let user = User::query().first().await?.expect("the account is created");
    assert_eq!(user.email, "ada@example.test");

    app.get("/install/finish")
        .cookie("installer_token", &token)
        .await
        .assert_ok()
        .assert_see("CrabHunt is ready");

    app.get("/install").await.assert_redirect_to("/login");
    app.get("/login")
        .await
        .assert_ok()
        .assert_inertia()
        .equals("name", "Acme Bugs");

    Ok(())
}

#[laravel::test]
async fn the_wizard_stays_off_in_tests_unless_enabled(app: Application) {
    app.get("/install").await.assert_not_found();
    app.get("/login").await.assert_ok();
}
