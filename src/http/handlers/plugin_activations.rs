use laravel::prelude::*;
use lavacrab_pluginkit::PluginKit;

use crate::http::handlers::manage_plugins::{done, refused};
use crate::models::{User, UserPolicy};

/// Turns an installed plugin on.
pub async fn store(
    Authenticated(admin): Authenticated<User>,
    kit: Inject<PluginKit>,
    Params(key): Params<String>,
) -> laravel::Result<Redirect> {
    admin.authorize(UserPolicy::manage, ()).await?;

    match kit.enable(&key).await {
        Ok(()) => done(&kit, &key, "Plugin turned on", ":name is on.").await,
        Err(problem) => refused(problem),
    }
}

/// Turns a plugin off and keeps its settings.
pub async fn destroy(
    Authenticated(admin): Authenticated<User>,
    kit: Inject<PluginKit>,
    Params(key): Params<String>,
) -> laravel::Result<Redirect> {
    admin.authorize(UserPolicy::manage, ()).await?;

    match kit.disable(&key).await {
        Ok(()) => done(&kit, &key, "Plugin turned off", ":name is off. Its settings are kept.").await,
        Err(problem) => refused(problem),
    }
}
