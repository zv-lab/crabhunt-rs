use laravel::prelude::*;
use lavacrab_pluginkit::PluginKit;
use serde_json::{Map, Value};

use crate::http::handlers::manage_plugins::{done, refused};
use crate::models::{User, UserPolicy};

/// Saves a plugin's settings. They differ from plugin to plugin, so PluginKit checks them
/// against the plugin's own list rather than an input struct.
pub async fn update(
    Authenticated(admin): Authenticated<User>,
    kit: Inject<PluginKit>,
    Params(key): Params<String>,
    mut request: Request,
) -> laravel::Result<Redirect> {
    admin.authorize(UserPolicy::manage, ()).await?;
    request.load_input().await?;
    let input: Map<String, Value> = request.parse()?;

    match kit.configure(&key, &input).await {
        Ok(_) => done(&kit, &key, "Settings saved", "Changes to :name are in effect.").await,
        Err(problem) => refused(problem),
    }
}
