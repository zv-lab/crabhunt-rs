use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{dashboard, locale, registrations, sessions, sso};

pub fn routes(route: &mut Router) {
    route.put("/locale", locale::update);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route.post("/login", sessions::store);
        route.get("/register", registrations::create);
        route.post("/register", registrations::store);
        route.get("/auth/{provider}/redirect", sso::redirect);
        route.get("/auth/{provider}/callback", sso::callback);
    });

    route.middleware(Authenticate).group(|route| {
        route.get("/", dashboard::show);
        route.post("/logout", sessions::destroy);
    });

    route.fallback(async || laravel::abort(404));
}
