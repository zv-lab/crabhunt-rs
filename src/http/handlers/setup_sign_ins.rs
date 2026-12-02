//! The one-time link the setup wizard's finish page leads to, so the first account starts signed
//! in instead of typing the password it has just chosen.

use laravel::auth::Auth;
use laravel::cache;
use laravel::prelude::*;
use laravel::str;

use crate::http::handlers::{dashboard, sessions};
use crate::http::toast::Toast;
use crate::models::User;

/// A link that signs `user` in once, within ten minutes.
pub async fn link(user: &User) -> laravel::Result<String> {
    let ticket = str::random(48);
    cache::put(&key(&ticket), user.id, 10.minutes()).await?;

    Ok(format!("/setup/sign-in/{ticket}"))
}

pub async fn show(Params(ticket): Params<String>, auth: Auth<User>) -> laravel::Result<Redirect> {
    let user = match cache::pull::<i64>(&key(&ticket)).await? {
        Some(id) => User::find(id).await?,
        None => None,
    };
    let Some(user) = user else {
        return Ok(redirect!(sessions::create));
    };

    auth.login(&user).await?;
    Toast::success("Welcome, :name").with("name", &user.name).flash()?;

    Ok(redirect!(dashboard::show))
}

fn key(ticket: &str) -> String {
    format!("setup-sign-in:{ticket}")
}
