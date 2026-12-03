use laravel::model::update;
use laravel::prelude::*;

use crate::http::toast::Toast;
use crate::models::{Project, Repository, RepositoryPolicy, User};
use crate::plugins::source_control::ensure_on;

/// Gives the repository a new webhook secret; the old one stops working at once.
pub async fn store(
    Authenticated(user): Authenticated<User>,
    _project: Project,
    mut repository: Repository,
) -> laravel::Result<Redirect> {
    ensure_on().await?;
    user.authorize(RepositoryPolicy::update, &repository).await?;

    update!(repository {
        webhook_secret: Some(laravel::str::random(40))
    })
    .await?;

    Toast::success("New webhook secret made")
        .description("Paste the secret into your repository's webhook settings.")
        .flash()?;

    Ok(Redirect::back())
}
