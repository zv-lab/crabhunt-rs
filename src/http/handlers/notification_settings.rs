use laravel::model::update;
use laravel::prelude::*;

use crate::http::toast::Toast;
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
    if user.email_notifications {
        Toast::success("Email notifications on")
            .description("Updates also arrive at :email.")
            .with("email", &user.email)
            .flash()?;
    } else {
        Toast::info("Email notifications off")
            .description("Updates still show up under the bell.")
            .flash()?;
    }

    Ok(Redirect::back())
}
