use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{
    announcement_dismissals, announcements, attachments, boards, comments, commits, dashboard, issue_assignees,
    issue_links, issues, locale, manage_overview, manage_plugins, manage_users, notification_reads,
    notification_settings, notifications, passwords, plugin_activations, plugin_installations, plugin_settings,
    plugin_uploads, profile, project_announcements, project_members, projects, registrations, repositories,
    repository_imports, sessions, setup_sign_ins, sso, status_changes, webhook_secrets, wiki_files, wiki_moves,
    wiki_pages, wiki_restorations, wiki_revisions, wiki_searches,
};
use crate::http::middleware::ensure_account_is_active;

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

    route
        .middleware((Authenticate, ensure_account_is_active))
        .group(|route| {
            route.get("/", dashboard::show);
            route.post("/logout", sessions::destroy);

            route.get("/profile", profile::edit);
            route.put("/profile", profile::update);
            route.put("/password", passwords::update);

            route.get("/manage", manage_overview::show);
            route.get("/manage/plugins", manage_plugins::index);
            route.post("/manage/plugins/{plugin}/installation", plugin_installations::store);
            route.delete("/manage/plugins/{plugin}/installation", plugin_installations::destroy);
            route.post("/manage/plugins/{plugin}/activation", plugin_activations::store);
            route.delete("/manage/plugins/{plugin}/activation", plugin_activations::destroy);
            route.put("/manage/plugins/{plugin}/settings", plugin_settings::update);
            route.post("/manage/plugins/uploads", plugin_uploads::store);
            route.delete("/manage/plugins/{plugin}/upload", plugin_uploads::destroy);
            route.get("/manage/users", manage_users::index);
            route.get("/manage/users/create", manage_users::create);
            route.post("/manage/users", manage_users::store);
            route.get("/manage/users/{user}/edit", manage_users::edit);
            route.put("/manage/users/{user}", manage_users::update);
            route.get("/manage/announcements", announcements::index);

            route.get("/announcements/create", announcements::create);
            route.post("/announcements", announcements::store);
            route.get("/announcements/{announcement}/edit", announcements::edit);
            route.put("/announcements/{announcement}", announcements::update);
            route.delete("/announcements/{announcement}", announcements::destroy);
            route.post(
                "/announcements/{announcement}/dismissal",
                announcement_dismissals::store,
            );

            route.get("/notifications", notifications::index);
            route.delete("/notifications", notifications::destroy);
            route.put("/notifications/{notification}", notifications::update);
            route.post("/notifications/read", notification_reads::store);
            route.delete("/notifications/read", notification_reads::destroy);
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

            route.get("/projects/{project}/announcements", project_announcements::index);

            route.get("/projects/{project}/repositories", repositories::index);
            route.get("/projects/{project}/repositories/create", repositories::create);
            route.post("/projects/{project}/repositories", repositories::store);
            route.scope_bindings().group(|route| {
                route.get("/projects/{project}/repositories/{repository}", repositories::show);
                route.get("/projects/{project}/repositories/{repository}/edit", repositories::edit);
                route.put("/projects/{project}/repositories/{repository}", repositories::update);
                route.delete("/projects/{project}/repositories/{repository}", repositories::destroy);
                route.post(
                    "/projects/{project}/repositories/{repository}/webhook-secret",
                    webhook_secrets::store,
                );
                route.post(
                    "/projects/{project}/repositories/{repository}/imports",
                    repository_imports::store,
                );
                route.get(
                    "/projects/{project}/repositories/{repository}/commits/{commit:sha}",
                    commits::show,
                );
                route.post(
                    "/projects/{project}/repositories/{repository}/commits/{commit:sha}/issue-links",
                    issue_links::store,
                );
                route.delete(
                    "/projects/{project}/repositories/{repository}/commits/{commit:sha}/issue-links/{issue_commit}",
                    issue_links::destroy,
                );
            });
            route.get("/projects/{project}/board", boards::index);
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
            route.put(
                "/projects/{project}/issues/{issue:number}/assignee",
                issue_assignees::update,
            );

            route.get("/projects/{project}/wiki", wiki_pages::index);
            route.get("/projects/{project}/wiki/create", wiki_pages::create);
            route.get("/projects/{project}/wiki/search", wiki_searches::index);
            route.post("/projects/{project}/wiki", wiki_pages::store);
            route.get("/projects/{project}/wiki/{wiki_page:slug}", wiki_pages::show);
            route.get("/projects/{project}/wiki/{wiki_page:slug}/edit", wiki_pages::edit);
            route.put("/projects/{project}/wiki/{wiki_page:slug}", wiki_pages::update);
            route.delete("/projects/{project}/wiki/{wiki_page:slug}", wiki_pages::destroy);
            route.post("/projects/{project}/wiki/{wiki_page:slug}/move", wiki_moves::store);
            route.get(
                "/projects/{project}/wiki/{wiki_page:slug}/revisions",
                wiki_revisions::index,
            );
            route.get(
                "/projects/{project}/wiki/{wiki_page:slug}/revisions/{wiki_revision:number}",
                wiki_revisions::show,
            );
            route.post(
                "/projects/{project}/wiki/{wiki_page:slug}/revisions/{wiki_revision:number}/restoration",
                wiki_restorations::store,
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
                route.get(
                    "/projects/{project}/wiki/{wiki_page:slug}/files/{wiki_file}",
                    wiki_files::show,
                );
                route.delete(
                    "/projects/{project}/wiki/{wiki_page:slug}/files/{wiki_file}",
                    wiki_files::destroy,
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
