use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde_json::json;

use crate::http::toast::Toast;
use crate::models::User;

#[laravel::input(fills = User)]
#[validate(authenticated)]
pub struct ProfileDetails {
    #[validate(required, max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email, ignore = user))]
    email: String,
}

pub async fn edit(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    Ok(inertia::render(
        "Profile/Edit",
        props! {
            profile => json!({
                "name": user.name,
                "email": user.email,
                "has_password": user.password.is_some(),
                "uses_sso": user.provider.is_some(),
                "email_notifications": user.email_notifications,
                "is_admin": user.is_admin,
                "created_at": user.created_at,
            }),
        },
    ))
}

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    Valid(form): Valid<ProfileDetails>,
) -> laravel::Result<Redirect> {
    let email_changed = form.email != user.email;
    update!(user { ..form }).await?;
    // Nobody has shown they own the new address yet, so single sign-on must not trust it: an
    // unverified account loses its password before an identity provider may link to it.
    if email_changed {
        update!(user {
            email_verified_at: None::<Timestamp>
        })
        .await?;
    }
    Toast::success("Profile saved").flash()?;

    Ok(redirect!(edit))
}
