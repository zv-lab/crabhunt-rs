use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};

use app::i18n::Locale;
use app::models::{Issue, Project, ProjectMember, Role, Site, User, WikiPage, WikiRevision};
use app::seeders::add_demo;
use laravel::model::create;
use laravel::testing::prelude::*;
use lavacrab_setupkit::SetupKit;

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
    let (storage, env_file): (PathBuf, PathBuf) = (path("setupkit").into(), path(".env").into());

    app::testing::configure()
        .with_envs([
            ("SETUPKIT_ENABLED", "true"),
            ("SETUPKIT_STORAGE", storage.to_str().unwrap()),
            ("SETUPKIT_ENV_FILE", env_file.to_str().unwrap()),
        ])
        .create()
}

async fn token() -> laravel::Result<String> {
    Ok(laravel::resolve::<SetupKit>().await?.setup_token()?)
}

/// The finish page's link into CrabHunt.
fn sign_in_link(page: &str) -> String {
    let start = page
        .find("/setup/sign-in/")
        .expect("the finish page links to a sign-in");
    let end = start + page[start..].find('"').expect("the link ends");
    page[start..end].to_owned()
}

#[laravel::test(app = uninstalled)]
async fn every_page_leads_to_the_wizard_until_setup_finishes(app: Application) {
    app.get("/login").await.assert_redirect_to("/install");
    app.get("/install")
        .await
        .assert_ok()
        .assert_see("Set up CrabHunt")
        .assert_see("Verify token");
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
        .assert_redirect_to("/install");

    Ok(())
}

#[laravel::test(app = uninstalled)]
async fn steps_open_in_order(app: Application) -> laravel::Result<()> {
    app.get("/install/account")
        .cookie("setupkit_token", &token().await?)
        .await
        .assert_redirect_to("/install/site");

    Ok(())
}

#[laravel::test(app = uninstalled)]
async fn setup_names_the_site_creates_the_first_account_and_closes_for_good(app: Application) -> laravel::Result<()> {
    let token = token().await?;

    app.get("/install/site")
        .cookie("setupkit_token", &token)
        .await
        .assert_ok()
        .assert_see("Step 5 of 7")
        .assert_see("Site name");

    app.post("/install/site")
        .cookie("setupkit_token", &token)
        .form([("name", "Acme Bugs"), ("locale", "id")])
        .await
        .assert_redirect_to("/install/account");

    let site = Site::current().await?.expect("the site is saved");
    assert_eq!(site.name, "Acme Bugs");

    app.post("/install/account")
        .cookie("setupkit_token", &token)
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
        .cookie("setupkit_token", &token)
        .header("accept-language", "id")
        .form([
            ("name", "Ada"),
            ("email", "Ada@Example.test"),
            ("password", "correct horse battery"),
            ("password_confirmation", "correct horse battery"),
        ])
        .await
        .assert_redirect_to("/install/demo");

    let user = User::query().first().await?.expect("the account is created");
    assert_eq!(user.email, "ada@example.test");

    app.get("/install/demo")
        .cookie("setupkit_token", &token)
        .await
        .assert_ok()
        .assert_see("Add the demo projects");

    // Leaving the box unticked starts with an empty workspace.
    app.post("/install/demo")
        .cookie("setupkit_token", &token)
        .form([("demo", "")])
        .await
        .assert_redirect_to("/install/finish");
    assert!(!Project::query().exists().await?);

    let finish = app
        .get("/install/finish")
        .cookie("setupkit_token", &token)
        .await
        .assert_ok()
        .assert_see("CrabHunt is ready")
        .text();
    let link = sign_in_link(&finish);

    app.get("/install").await.assert_redirect_to("/login");

    // The finish page opens CrabHunt signed in, once.
    app.get(&link)
        .await
        .assert_redirect_to("/")
        .assert_authenticated_as(&user);
    app.get(&link).await.assert_redirect_to("/login");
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

#[laravel::test(app = uninstalled)]
async fn the_demo_projects_come_from_laravel_for_rust_and_the_first_account_runs_them(
    app: Application,
) -> laravel::Result<()> {
    create!(Site {
        name: "CrabHunt",
        locale: Locale::En,
    })
    .await?;
    let ada = User::factory().create().await?;

    app.post("/install/demo")
        .cookie("setupkit_token", &token().await?)
        .form([("demo", "1")])
        .await
        .assert_redirect_to("/install/finish");

    let framework = Project::query().filter(Project::key.eq("LRF")).first_or_fail().await?;
    let issues = Issue::query()
        .filter(Issue::project_id.eq(framework.id))
        .count()
        .await?;
    assert!(issues > 20);
    assert_eq!(framework.last_issue_number as u64, issues);
    assert_eq!(framework.role_of(&ada).await?, Some(Role::Manager));

    // The people behind the issues keep their names, but can't sign in or be emailed.
    let reporters = User::query().filter(User::id.ne(ada.id)).get().await?;
    assert!(!reporters.is_empty());
    assert!(
        reporters
            .iter()
            .all(|user| user.password.is_none() && user.email.ends_with("@example.com"))
    );
    assert!(reporters.iter().any(|user| user.name == "Taylor Otwell"));

    // Each project gets a wiki, written by whoever runs it, with some history to look through.
    let home = WikiPage::find_by_slug(framework.id, "home")
        .await?
        .expect("the wiki has a home page");
    assert_eq!(home.user_id, Some(ada.id));
    let revisions = WikiRevision::query()
        .filter(WikiRevision::wiki_page_id.eq(home.id))
        .count()
        .await?;
    assert_eq!(revisions, 2);

    let pages = WikiPage::query().with(WikiPage::project).get().await?;
    assert!(pages.len() > 10);
    for page in &pages {
        for target in wiki_links(&page.body) {
            let (key, slug) = match target.strip_prefix('/').and_then(|path| path.split_once('/')) {
                Some((key, slug)) => (key, slug),
                None => (page.project.key.as_str(), target),
            };
            assert!(
                pages.iter().any(|other| other.project.key == key && other.slug == slug),
                "{}/{} links to the missing page {key}/{slug}",
                page.project.key,
                page.slug,
            );
        }
    }

    Ok(())
}

/// The pages a wiki body links to with `[[slug]]`, `[[slug|text]]` or `[[/KEY/slug]]`.
fn wiki_links(body: &str) -> Vec<&str> {
    body.split("[[")
        .skip(1)
        .filter_map(|rest| rest.split_once("]]"))
        .map(|(link, _)| link.split('|').next().unwrap_or(link))
        .collect()
}

#[laravel::test(app = uninstalled)]
async fn adding_the_demo_twice_changes_nothing(_app: Application) -> laravel::Result<()> {
    create!(User::factory() { is_admin: true }).await?;
    add_demo(None).await?;
    let (projects, members) = (Project::query().count().await?, ProjectMember::query().count().await?);
    let (pages, revisions) = (WikiPage::query().count().await?, WikiRevision::query().count().await?);
    assert!(pages > 0);

    add_demo(None).await?;

    assert_eq!(Project::query().count().await?, projects);
    assert_eq!(ProjectMember::query().count().await?, members);
    assert_eq!(WikiPage::query().count().await?, pages);
    assert_eq!(WikiRevision::query().count().await?, revisions);

    Ok(())
}

#[laravel::test(app = uninstalled)]
async fn going_back_to_the_account_changes_it_instead_of_adding_another(app: Application) -> laravel::Result<()> {
    let token = token().await?;

    app.post("/install/site")
        .cookie("setupkit_token", &token)
        .form([("name", "Acme Bugs"), ("locale", "en")])
        .await
        .assert_redirect_to("/install/account");
    app.post("/install/account")
        .cookie("setupkit_token", &token)
        .form([
            ("name", "Ada"),
            ("email", "ada@example.test"),
            ("password", "correct horse battery"),
            ("password_confirmation", "correct horse battery"),
        ])
        .await
        .assert_redirect_to("/install/demo");

    app.get("/install/account")
        .cookie("setupkit_token", &token)
        .await
        .assert_ok()
        .assert_see("Back to Site")
        .assert_see("New password")
        .assert_see("Save changes")
        .assert_see_html(r#"value="ada@example.test""#);

    app.post("/install/account")
        .cookie("setupkit_token", &token)
        .form([
            ("name", "Ada Lovelace"),
            ("email", "ada@example.test"),
            ("password", "a new password"),
            ("password_confirmation", "not the same"),
        ])
        .await
        .assert_unprocessable();

    app.post("/install/account")
        .cookie("setupkit_token", &token)
        .form([
            ("name", "Ada Lovelace"),
            ("email", "ada@example.test"),
            ("password", ""),
            ("password_confirmation", ""),
        ])
        .await
        .assert_redirect_to("/install/demo");

    let users = User::query().get().await?;
    assert_eq!(users.len(), 1);
    assert_eq!(users[0].name, "Ada Lovelace");

    Ok(())
}
