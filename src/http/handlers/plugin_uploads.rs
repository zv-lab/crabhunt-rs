use laravel::http::UploadedFile;
use laravel::prelude::*;
use laravel::validation::InvalidInput;
use lavacrab_pluginkit_wasm::{WasmError, WasmHost};

use crate::http::toast::Toast;
use crate::models::{User, UserPolicy};

#[laravel::input]
#[validate(authorize(UserPolicy::manage))]
pub struct UploadPlugin {
    /// A WebAssembly component built for LavaCrab PluginKit.
    #[validate(required, max_kilobytes(10240))]
    module: UploadedFile,
}

/// Makes an uploaded plugin available to install, or replaces an earlier upload of it.
pub async fn store(wasm: Inject<WasmHost>, Valid(form): Valid<UploadPlugin>) -> laravel::Result<Redirect> {
    let module = form.module.bytes().await?;
    let manifest = wasm
        .upload(module.to_vec())
        .await
        .map_err(|error| refused("module", error))?;

    Toast::success("Plugin uploaded")
        .description(":name :version is ready to install.")
        .with("name", &manifest.name)
        .with("version", &manifest.version)
        .flash()?;

    Ok(Redirect::back())
}

/// Deletes an uploaded plugin that isn't installed, with what it stored.
pub async fn destroy(
    Authenticated(admin): Authenticated<User>,
    wasm: Inject<WasmHost>,
    Params(key): Params<String>,
) -> laravel::Result<Redirect> {
    admin.authorize(UserPolicy::manage, ()).await?;
    wasm.remove(&key).await.map_err(|error| refused("plugin", error))?;

    Toast::success("Plugin removed")
        .description("Upload it again to use it.")
        .flash()?;

    Ok(Redirect::back())
}

/// Shows why the host refused, under `field`; a missing plugin is a 404 and a failure an error.
fn refused(field: &str, error: WasmError) -> laravel::Error {
    match error {
        WasmError::Failed(error) => error,
        WasmError::Unknown(_) => laravel::abort(404),
        error => {
            let mut invalid = InvalidInput::new();
            invalid.add(field, error.to_string());
            invalid.into()
        }
    }
}
