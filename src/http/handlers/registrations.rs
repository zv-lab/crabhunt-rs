use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::http::toast::Toast;
use crate::i18n::Locale;

use crate::http::handlers::dashboard;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct Registration {
    #[validate(required, max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(required, email, unique(User::email))]
    email: String,
    #[validate(required, password, confirmed)]
    password: Password,
}

pub async fn create() -> Page {
    inertia::render("auth/Register", props! {})
}

pub async fn store(auth: Auth<User>, session: Session, Valid(form): Valid<Registration>) -> laravel::Result<Redirect> {
    let user = create!(User {
        name: &form.name,
        email: &form.email,
        password: &form.password,
        locale: session.get::<Locale>("locale"),
    })
    .await?;

    auth.login(&user).await?;
    Toast::success("Welcome to CrabHunt")
        .description("Create a project, then invite your team to start tracking issues.")
        .flash()?;

    Ok(redirect!(dashboard::show))
}
