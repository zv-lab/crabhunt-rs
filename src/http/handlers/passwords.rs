use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::prelude::*;

use crate::http::toast::Toast;
use crate::models::User;

#[laravel::input]
#[validate(authenticated)]
pub struct NewPassword {
    #[validate(required, current_password)]
    current_password: Password,
    #[validate(required, password, confirmed)]
    password: Password,
}

pub async fn update(auth: Auth<User>, Valid(form): Valid<NewPassword>) -> laravel::Result<Redirect> {
    auth.update_password(&form.password).await?;
    Toast::success("Password changed")
        .description("Your other devices were signed out. This one stays signed in.")
        .flash()?;

    Ok(Redirect::back())
}
