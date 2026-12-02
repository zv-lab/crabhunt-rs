use app::models::User;
use laravel::hash::PasswordHash;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn users_see_their_profile(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { name: "Ani", email: "ani@example.com" }).await?;

    app.get("/profile")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Profile/Edit")
        .equals("profile.name", "Ani")
        .equals("profile.has_password", true)
        .equals("profile.uses_sso", false);

    Ok(())
}

#[laravel::test]
async fn users_can_change_their_name_and_email(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(User::factory() { email: "taken@example.com" }).await?;

    app.put("/profile")
        .acting_as(&user)
        .from("/profile")
        .form([("name", "Ani"), ("email", "taken@example.com")])
        .await
        .assert_redirect_back_with_errors(&["email"]);

    app.put("/profile")
        .acting_as(&user)
        .form([("name", "Ani Lestari"), ("email", "Ani@Example.com")])
        .await
        .assert_redirect_to("/profile");

    let user = User::find_or_fail(user.id).await?;
    assert_eq!(user.name, "Ani Lestari");
    assert_eq!(user.email, "ani@example.com");
    assert!(user.email_verified_at.is_none(), "a new address is not verified yet");

    app.put("/profile")
        .acting_as(&user)
        .form([("name", "Ani"), ("email", "ani@example.com")])
        .await
        .assert_redirect_to("/profile");
    assert_eq!(User::find_or_fail(user.id).await?.name, "Ani");

    Ok(())
}

#[laravel::test]
async fn changing_a_password_needs_the_current_one(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { email: "ani@example.com" }).await?;

    app.put("/password")
        .acting_as(&user)
        .from("/profile")
        .form([
            ("current_password", "wrong"),
            ("password", "new-password"),
            ("password_confirmation", "new-password"),
        ])
        .await
        .assert_redirect_back_with_errors(&["current_password"]);

    app.put("/password")
        .acting_as(&user)
        .from("/profile")
        .form([
            ("current_password", "password"),
            ("password", "new-password"),
            ("password_confirmation", "new-password"),
        ])
        .await
        .assert_redirect_back_without_errors();

    app.post("/login")
        .form([("email", "ani@example.com"), ("password", "new-password")])
        .await
        .assert_authenticated_as(&user);

    Ok(())
}

#[laravel::test]
async fn single_sign_on_accounts_have_no_password_to_change(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { password: None::<PasswordHash> }).await?;

    app.get("/profile")
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("profile.has_password", false);

    Ok(())
}
