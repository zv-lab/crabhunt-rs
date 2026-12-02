use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{
    attachments, comments, dashboard, issues, locale, notification_reads, notification_settings, notifications,
    project_members, projects, registrations, sessions, setup_sign_ins, sso, status_changes,
};

pub fn routes(route: &mut Router) {
    route.put("/locale", locale::update);
    route.get("/setup/sign-in/{ticket}", setup_sign_ins::show);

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

        route.get("/notifications", notifications::index);
        route.put("/notifications/{notification}", notifications::update);
        route.post("/notifications/read", notification_reads::store);
        route.put("/notification-settings", notification_settings::update);

        route.get("/projects", projects::index);
        route.get("/projects/create", projects::create);
        route.post("/projects", projects::store);
        route.get("/projects/{project}", projects::show);
        route.get("/projects/{project}/edit", projects::edit);
        route.put("/projects/{project}", projects::update);
        route.delete("/projects/{project}", projects::destroy);

        route.get("/projects/{project}/members", project_members::index);
        route.post("/projects/{project}/members", project_members::store);
        route.put("/projects/{project}/members/{member}", project_members::update);
        route.delete("/projects/{project}/members/{member}", project_members::destroy);

        route.get("/projects/{project}/issues/create", issues::create);
        route.post("/projects/{project}/issues", issues::store);
        route.get("/projects/{project}/issues/{issue:number}", issues::show);
        route.get("/projects/{project}/issues/{issue:number}/edit", issues::edit);
        route.put("/projects/{project}/issues/{issue:number}", issues::update);
        route.delete("/projects/{project}/issues/{issue:number}", issues::destroy);
        route.post(
            "/projects/{project}/issues/{issue:number}/status-changes",
            status_changes::store,
        );

        route.scope_bindings().group(|route| {
            route.get(
                "/projects/{project}/issues/{issue:number}/attachments/{attachment}",
                attachments::show,
            );
            route.delete(
                "/projects/{project}/issues/{issue:number}/attachments/{attachment}",
                attachments::destroy,
            );
            route.post("/projects/{project}/issues/{issue:number}/comments", comments::store);
            route.put(
                "/projects/{project}/issues/{issue:number}/comments/{comment}",
                comments::update,
            );
            route.delete(
                "/projects/{project}/issues/{issue:number}/comments/{comment}",
                comments::destroy,
            );
        });
    });

    route.fallback(async || laravel::abort(404));
}
