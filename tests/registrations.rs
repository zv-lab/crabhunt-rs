use app::models::User;
use laravel::testing::prelude::*;

#[laravel::test]
async fn people_can_register(app: Application) -> laravel::Result<()> {
    app.get("/register").await.assert_inertia().component("auth/Register");

    app.post("/register")
        .form([
            ("name", "Ani"),
            ("email", "Ani@crabhunt.test"),
            ("password", "correct-horse-battery"),
            ("password_confirmation", "correct-horse-battery"),
        ])
        .await
        .assert_redirect_to("/")
        .assert_authenticated();

    app.assert_database_has("users", json!({ "name": "Ani", "email": "ani@crabhunt.test" }))
        .await;

    Ok(())
}

#[laravel::test]
async fn an_email_can_only_be_registered_once(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/register")
        .from("/register")
        .form([
            ("name", "Ani"),
            ("email", user.email.as_str()),
            ("password", "correct-horse-battery"),
            ("password_confirmation", "correct-horse-battery"),
        ])
        .await
        .assert_redirect_back_with_errors(&["email"])
        .assert_guest();

    Ok(())
}
