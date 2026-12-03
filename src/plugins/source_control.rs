use lavacrab_pluginkit::{Plugin, PluginKit, Setting, Settings, async_trait};

use crate::models::{CLOSING_WORDS, Repository, word_list};

/// Repositories for each project, whose commits are kept, browsed and linked to the issues they
/// mention; a commit that says it fixes an issue resolves it.
pub struct SourceControl;

const KEY: &str = "source_control";

#[async_trait]
impl Plugin for SourceControl {
    fn key(&self) -> &'static str {
        KEY
    }

    fn name(&self) -> &'static str {
        "Source Control"
    }

    fn description(&self) -> &'static str {
        "Connect each project's GitHub, GitLab, Gitea or Forgejo repositories, browse their commits, and link commits to the issues they mention."
    }

    fn version(&self) -> &'static str {
        "1.0.0"
    }

    fn author(&self) -> Option<&'static str> {
        Some("CrabHunt")
    }

    fn settings(&self) -> Vec<Setting> {
        vec![
            Setting::text("closing_words", "Words that fix an issue")
                .default(CLOSING_WORDS)
                .required()
                .max_length(255)
                .help("Separate them with commas. A commit that says one before an issue, as in “Fixes CRAB-12”, fixes it."),
            Setting::select(
                "on_fix",
                "When a commit fixes an issue",
                &[
                    ("resolve", "Resolve the issue"),
                    ("link", "Only link the commit"),
                ],
            )
            .default("resolve")
            .help("An issue is resolved only when whoever pushed may resolve it by hand."),
        ]
    }

    async fn uninstalling(&self) -> laravel::Result<()> {
        Repository::query().delete().await?;

        Ok(())
    }
}

/// The plugin's settings while it is on, or nothing while it is off.
pub async fn settings() -> laravel::Result<Option<Settings>> {
    laravel::resolve::<PluginKit>().await?.settings(KEY).await
}

/// The settings, or a `404` while the plugin is off, as if repositories weren't there.
pub async fn ensure_on() -> laravel::Result<Settings> {
    settings().await?.ok_or_else(|| laravel::abort(404))
}

/// The words that say a commit fixes the issues after them.
pub fn closing_words(settings: &Settings) -> Vec<String> {
    word_list(settings.text("closing_words"))
}

/// Whether a commit that fixes an issue resolves it.
pub fn resolves(settings: &Settings) -> bool {
    settings.text("on_fix") != "link"
}
