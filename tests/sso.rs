use app::models::User;
use laravel::auth::social;
use laravel::model::create;
use laravel::testing::prelude::*;

const OIDC: &str = "oidc";

#[laravel::test]
async fn the_login_page_redirects_to_the_identity_provider(app: Application) {
    let social = social::fake();

    app.get("/auth/oidc/redirect").await.assert_redirect();

    social.assert_redirected(OIDC);
}

#[laravel::test]
async fn first_sign_in_creates_a_verified_account(app: Application) -> laravel::Result<()> {
    let _social = social::fake().with(
        OIDC,
        social::User::fake("oidc-1")
            .name("Budi")
            .verified_email("budi@example.com"),
    );

    let response = app.get("/auth/oidc/callback").await;

    response.assert_redirect_to("/").assert_authenticated();

    let user = User::first_where(User::email.eq("budi@example.com"))
        .await?
        .expect("user was created");
    assert_eq!(user.name, "Budi");
    assert_eq!(user.provider_id.as_deref(), Some("oidc-1"));
    assert!(user.password.is_none());
    assert!(user.email_verified_at.is_some());

    Ok(())
}

#[laravel::test]
async fn sign_in_links_an_existing_account_by_verified_email(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { email: "budi@example.com" }).await?;
    let _social = social::fake().with(OIDC, social::User::fake("oidc-1").verified_email("budi@example.com"));

    app.get("/auth/oidc/callback").await.assert_authenticated_as(&user);

    app.assert_database_has(
        "users",
        json!({ "id": user.id, "provider": OIDC, "provider_id": "oidc-1" }),
    )
    .await;
    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test]
async fn linking_an_unverified_account_drops_its_password(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory().unverified() { email: "budi@example.com" }).await?;
    let _social = social::fake().with(OIDC, social::User::fake("oidc-1").verified_email("budi@example.com"));

    app.get("/auth/oidc/callback").await.assert_authenticated_as(&user);

    let user = User::find(user.id).await?.expect("user exists");
    assert!(user.password.is_none());
    assert!(user.email_verified_at.is_some());

    Ok(())
}

#[laravel::test]
async fn claiming_an_unverified_account_signs_out_whoever_registered_it(app: Application) -> laravel::Result<()> {
    let squatter = app
        .post("/register")
        .form([
            ("name", "Squatter"),
            ("email", "budi@example.com"),
            ("password", "correct-horse-battery"),
            ("password_confirmation", "correct-horse-battery"),
            ("remember", "true"),
        ])
        .await;
    squatter.assert_authenticated();

    let _social = social::fake().with(OIDC, social::User::fake("oidc-1").verified_email("budi@example.com"));
    app.get("/auth/oidc/callback").await.assert_authenticated();

    app.get("/")
        .with_cookies_from(&squatter)
        .await
        .assert_redirect_to("/login");

    Ok(())
}

#[laravel::test]
async fn an_unverified_email_is_not_trusted(app: Application) -> laravel::Result<()> {
    User::factory().create().await?;
    let _social = social::fake().with(
        OIDC,
        social::User::fake("oidc-1").unverified_email("someone@example.com"),
    );

    app.get("/auth/oidc/callback")
        .await
        .assert_redirect_to("/login")
        .assert_guest();

    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test]
async fn cancelling_at_the_identity_provider_returns_to_the_login_page(app: Application) {
    let _social = social::fake().denied(OIDC);

    app.get("/auth/oidc/callback")
        .await
        .assert_redirect_to("/login")
        .assert_guest();
}
