use laravel::model::update;
use laravel::prelude::*;

use crate::http::toast::Toast;
use crate::models::{Notification, User};

/// Marks every unread notification of the user as read.
pub async fn store(Authenticated(user): Authenticated<User>) -> laravel::Result<Redirect> {
    update!(Notification::query().filter(Notification::user_id.eq(user.id) & Notification::read_at.is_null()) {
        read_at: laravel::now(),
    })
    .await?;
    Toast::success("All caught up")
        .description("Every notification is marked as read.")
        .flash()?;

    Ok(Redirect::back())
}
