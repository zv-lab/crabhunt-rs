use laravel::prelude::*;
use lavacrab_pluginkit::PluginKit;

use crate::http::handlers::manage_plugins::{done, refused};
use crate::models::{User, UserPolicy};

/// Installs a plugin, which also turns it on.
pub async fn store(
    Authenticated(admin): Authenticated<User>,
    kit: Inject<PluginKit>,
    Params(key): Params<String>,
) -> laravel::Result<Redirect> {
    admin.authorize(UserPolicy::manage, ()).await?;

    match kit.install(&key).await {
        Ok(()) => done(&kit, &key, "Plugin installed", ":name is on.").await,
        Err(problem) => refused(problem),
    }
}

/// Uninstalls a plugin and forgets its settings.
pub async fn destroy(
    Authenticated(admin): Authenticated<User>,
    kit: Inject<PluginKit>,
    Params(key): Params<String>,
) -> laravel::Result<Redirect> {
    admin.authorize(UserPolicy::manage, ()).await?;

    match kit.uninstall(&key).await {
        Ok(()) => done(&kit, &key, "Plugin uninstalled", ":name and its settings are gone.").await,
        Err(problem) => refused(problem),
    }
}
