use laravel::prelude::*;

use crate::http::toast::Toast;
use crate::jobs::ImportCommits;
use crate::models::{Project, Repository, RepositoryPolicy, User};
use crate::plugins::source_control::ensure_on;

#[laravel::input]
#[validate(authenticated)]
pub struct ImportForm {
    /// Every page of history, rather than the newest commits of each branch.
    #[serde(default)]
    everything: bool,
}

/// Reads the repository's history from its host in the background.
pub async fn store(
    Authenticated(user): Authenticated<User>,
    _project: Project,
    repository: Repository,
    Valid(form): Valid<ImportForm>,
) -> laravel::Result<Redirect> {
    ensure_on().await?;
    user.authorize(RepositoryPolicy::update, &repository).await?;

    ImportCommits {
        repository,
        everything: form.everything,
    }
    .dispatch()
    .await?;

    Toast::success("Import started")
        .description("Commits show up here as they arrive. Refresh the page in a moment.")
        .flash()?;

    Ok(Redirect::back())
}
