use app::models::User;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn only_administrators_can_manage_accounts(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;

    app.get("/manage/users").acting_as(&user).await.assert_status(403);
    app.get(format!("/manage/users/{}/edit", other.id))
        .acting_as(&user)
        .await
        .assert_status(403);
    app.post("/manage/users")
        .acting_as(&user)
        .form([("name", "Ani"), ("email", "ani@example.com"), ("password", "password")])
        .await
        .assert_status(403);

    Ok(())
}

#[laravel::test]
async fn administrators_see_every_account(app: Application) -> laravel::Result<()> {
    let admin = create!(User::factory().admin() { name: "Ada" }).await?;
    create!(User::factory().disabled() { name: "Budi" }).await?;

    app.get("/manage/users")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Manage/Users/Index")
        .has_count("users", 2)
        .equals("users.0.name", "Ada")
        .equals("users.0.is_admin", true)
        .equals("users.1.disabled", true);

    Ok(())
}

#[laravel::test]
async fn administrators_can_create_accounts(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;

    app.post("/manage/users")
        .acting_as(&admin)
        .form([
            ("name", "Ani"),
            ("email", "Ani@Example.com"),
            ("password", "secret-password"),
            ("is_admin", "true"),
        ])
        .await
        .assert_redirect_to("/manage/users");

    let ani = User::first_where(User::email.eq("ani@example.com"))
        .await?
        .expect("the account was created");
    assert!(ani.is_admin);
    assert!(ani.email_verified_at.is_some());

    app.post("/login")
        .form([("email", "ani@example.com"), ("password", "secret-password")])
        .await
        .assert_authenticated_as(&ani);

    Ok(())
}

#[laravel::test]
async fn administrators_can_change_and_turn_off_accounts(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    let url = format!("/manage/users/{}", user.id);

    app.put(&url)
        .acting_as(&admin)
        .form([
            ("name", "Budi Santoso"),
            ("email", "budi@example.com"),
            ("password", ""),
        ])
        .await
        .assert_redirect_to("/manage/users");

    let user = User::find_or_fail(user.id).await?;
    assert_eq!(user.name, "Budi Santoso");
    assert!(user.is_disabled());
    assert!(!user.is_admin);

    app.post("/login")
        .from("/login")
        .form([("email", "budi@example.com"), ("password", "password")])
        .await
        .assert_redirect_back_with_errors(&["email"])
        .assert_guest();

    app.put(&url)
        .acting_as(&admin)
        .form([
            ("name", "Budi Santoso"),
            ("email", "budi@example.com"),
            ("password", "new-password"),
            ("active", "true"),
        ])
        .await
        .assert_redirect_to("/manage/users");

    let user = User::find_or_fail(user.id).await?;
    assert!(!user.is_disabled());
    app.post("/login")
        .form([("email", "budi@example.com"), ("password", "new-password")])
        .await
        .assert_authenticated_as(&user);

    Ok(())
}

#[laravel::test]
async fn administrators_cannot_lock_themselves_out(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let url = format!("/manage/users/{}", admin.id);
    let email = admin.email.clone();

    app.put(&url)
        .acting_as(&admin)
        .from("/manage/users")
        .form([("name", "Ada"), ("email", email.as_str()), ("active", "true")])
        .await
        .assert_redirect_back_with_errors(&["is_admin"]);
    app.put(&url)
        .acting_as(&admin)
        .from("/manage/users")
        .form([("name", "Ada"), ("email", email.as_str()), ("is_admin", "true")])
        .await
        .assert_redirect_back_with_errors(&["active"]);

    let admin = User::find_or_fail(admin.id).await?;
    assert!(admin.is_admin);
    assert!(!admin.is_disabled());

    Ok(())
}

#[laravel::test]
async fn turned_off_accounts_are_signed_out(app: Application) -> laravel::Result<()> {
    let user = User::factory().disabled().create().await?;

    app.get("/").acting_as(&user).await.assert_redirect_to("/login");

    Ok(())
}
