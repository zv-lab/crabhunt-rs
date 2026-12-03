use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use lavacrab_pluginkit::PluginKit;
use serde_json::json;

use crate::config::services::OidcConfig;
use crate::i18n::Locale;
use crate::models::{Announcement, Notification, Site, User};
use crate::plugins::{announcements, source_control};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;
        let config = laravel::config();
        let oidc = config.section::<OidcConfig>();
        let site = Site::current().await?;
        let unread = match &user {
            Some(user) => {
                Notification::query()
                    .filter(Notification::user_id.eq(user.id) & Notification::read_at.is_null())
                    .count()
                    .await?
            }
            None => 0,
        };

        // While the plugin is on: the banners for this user, and whether they write announcements.
        let announcements = match (&user, announcements::settings().await?) {
            (Some(user), Some(_)) => Some(json!({
                "banners": Announcement::banners_for(user).await?,
                "writes": if user.is_admin {
                    Some("all")
                } else if !Announcement::projects_writable_by(user).await?.is_empty() {
                    Some("projects")
                } else {
                    None
                },
            })),
            _ => None,
        };

        Ok(props! {
            announcements,
            source_control => source_control::settings().await?.is_some(),
            name => site.as_ref().map_or_else(|| config.app.name.clone(), |site| site.name.clone()),
            locale => Locale::of(request, user.as_ref().and_then(|user| user.locale), site.map(|site| site.locale)),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
            auth => json!({
                "user": user.map(|user| json!({ "id": user.id, "name": user.name, "email": user.email, "is_admin": user.is_admin })),
                "unread": unread,
            }),
            sso => oidc.enabled().then(|| json!({ "name": oidc.name })),
            plugins => laravel::resolve::<PluginKit>().await?.shared().await?,
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
