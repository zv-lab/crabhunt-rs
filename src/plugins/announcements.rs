use lavacrab_pluginkit::{Plugin, PluginKit, Setting, Settings, async_trait};

use crate::models::Announcement;

/// Banners across the top of the pages, for the whole site or one project, each for the people
/// it is meant for and shown between two moments.
pub struct Announcements;

const KEY: &str = "announcements";

#[async_trait]
impl Plugin for Announcements {
    fn key(&self) -> &'static str {
        KEY
    }

    fn name(&self) -> &'static str {
        "Announcements"
    }

    fn description(&self) -> &'static str {
        "Put banners at the top of every page, or of one project's pages, for the roles you choose, and schedule when they show."
    }

    fn version(&self) -> &'static str {
        "3.0.0"
    }

    fn author(&self) -> Option<&'static str> {
        Some("CrabHunt")
    }

    fn settings(&self) -> Vec<Setting> {
        vec![
            Setting::select(
                "writers",
                "Who writes announcements",
                &[
                    ("managers", "Administrators, and managers for their projects"),
                    ("admins", "Administrators only"),
                ],
            )
            .default("managers")
            .help("Administrators always write announcements for every project."),
        ]
    }

    async fn uninstalling(&self) -> laravel::Result<()> {
        Announcement::query().delete().await?;

        Ok(())
    }
}

/// The plugin's settings while it is on, or nothing while it is off.
pub async fn settings() -> laravel::Result<Option<Settings>> {
    laravel::resolve::<PluginKit>().await?.settings(KEY).await
}

/// Turns away a request to announcements while the plugin is off, as if they weren't there.
pub async fn ensure_on() -> laravel::Result<()> {
    settings().await?.map(|_| ()).ok_or_else(|| laravel::abort(404))
}

/// Whether project managers may write announcements for their projects.
pub async fn managers_may_write() -> laravel::Result<bool> {
    Ok(settings()
        .await?
        .is_some_and(|settings| settings.text("writers") != "admins"))
}
