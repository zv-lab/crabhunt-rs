use laravel::model::update;
use laravel::prelude::*;

use crate::models::User;

#[laravel::input(fills = User)]
#[validate(authenticated)]
pub struct NotificationSettings {
    email_notifications: bool,
}

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    Valid(form): Valid<NotificationSettings>,
) -> laravel::Result<Redirect> {
    update!(user { ..form }).await?;

    Ok(Redirect::back())
}
