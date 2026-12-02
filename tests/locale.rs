use laravel::testing::prelude::*;

#[laravel::test]
async fn english_is_the_default_locale(app: Application) {
    app.get("/login").await.assert_inertia().equals("locale", "en");
}

#[laravel::test]
async fn the_browser_language_picks_a_supported_locale(app: Application) {
    app.get("/login")
        .header("accept-language", "id-ID,id;q=0.9,en;q=0.8")
        .await
        .assert_see_html(r#"<html lang="id">"#)
        .assert_inertia()
        .equals("locale", "id");

    app.get("/login")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_inertia()
        .equals("locale", "en");
}

#[laravel::test]
async fn visitors_can_choose_a_locale(app: Application) {
    let response = app.put("/locale").from("/login").form([("locale", "id")]).await;

    response.assert_redirect_to("/login");

    app.get("/login")
        .header("accept-language", "en")
        .with_cookies_from(&response)
        .await
        .assert_inertia()
        .equals("locale", "id");
}

#[laravel::test]
async fn unsupported_locales_are_rejected(app: Application) {
    app.put("/locale")
        .from("/login")
        .form([("locale", "fr")])
        .await
        .assert_redirect_back_with_errors(&["locale"]);
}
