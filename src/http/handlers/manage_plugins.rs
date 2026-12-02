use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::InvalidInput;
use lavacrab_pluginkit::{PluginKit, Problem};
use lavacrab_pluginkit_wasm::{WIT_PACKAGE, WasmHost};
use serde_json::json;

use crate::http::toast::Toast;
use crate::models::{User, UserPolicy};

pub async fn index(
    Authenticated(admin): Authenticated<User>,
    kit: Inject<PluginKit>,
    wasm: Inject<WasmHost>,
) -> laravel::Result<Page> {
    admin.authorize(UserPolicy::manage, ()).await?;

    Ok(inertia::render(
        "Manage/Plugins",
        props! {
            plugins => kit.list().await?,
            engine => json!({
                "version": lavacrab_pluginkit::VERSION,
                "wasm_version": lavacrab_pluginkit_wasm::VERSION,
                "contract": WIT_PACKAGE,
                "sandbox": wasm.sandbox(),
            }),
        },
    ))
}

/// Turns a refused plugin action into what the page shows: field errors for settings, and an
/// error under `plugin` for the rest, so the page can show it on the plugin's card.
pub(crate) fn refused(problem: Problem) -> laravel::Result<Redirect> {
    let message = match problem {
        Problem::Failed(error) => return Err(error),
        Problem::Unknown(key) => return Err(laravel::Error::new(404, Problem::Unknown(key))),
        Problem::Invalid(errors) => {
            let mut invalid = InvalidInput::new();
            for (key, message) in errors {
                invalid.add(key, message);
            }
            return Err(invalid.into());
        }
        Problem::NotInstalled => "Install the plugin first.".to_owned(),
        Problem::AlreadyInstalled => "The plugin is already installed.".to_owned(),
        Problem::Requires(missing) => format!("Turn on {} first.", missing.join(", ")),
        Problem::NeededBy(dependents) => format!("Turn off {} first.", dependents.join(", ")),
    };
    let mut invalid = InvalidInput::new();
    invalid.add("plugin", message);

    Err(invalid.into())
}

/// The toast for a plugin action that went through, naming the plugin.
pub(crate) async fn done(
    kit: &PluginKit,
    key: &str,
    title: &'static str,
    description: &'static str,
) -> laravel::Result<Redirect> {
    let plugin = kit.find(key).await.ok().or_abort(404)?;
    Toast::success(title)
        .description(description)
        .with("name", plugin.name)
        .flash()?;

    Ok(Redirect::back())
}
