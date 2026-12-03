use laravel::model::update;
use laravel::prelude::*;

use crate::http::toast::Toast;
use crate::models::{Project, ProjectPolicy, User};

/// Connects the project's repository, or gives it a new secret; the old one stops working at once.
pub async fn store(Authenticated(user): Authenticated<User>, mut project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::update, &project).await?;

    let renewed = project.webhook_secret.is_some();
    update!(project {
        webhook_secret: Some(laravel::str::random(40))
    })
    .await?;

    Toast::success(if renewed {
        "New webhook secret made"
    } else {
        "Repository webhook ready"
    })
    .description("Paste the secret into your repository's webhook settings.")
    .flash()?;

    Ok(Redirect::back())
}

/// Disconnects the repository: its pushes are turned away, and commits already linked stay.
pub async fn destroy(Authenticated(user): Authenticated<User>, mut project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::update, &project).await?;

    update!(project {
        webhook_secret: None::<String>,
        last_push_at: None
    })
    .await?;

    Toast::success("Repository disconnected").flash()?;

    Ok(Redirect::back())
}
