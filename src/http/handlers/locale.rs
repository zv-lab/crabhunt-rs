use laravel::auth::Auth;
use laravel::model::update;
use laravel::prelude::*;

use crate::http::toast::Toast;
use crate::i18n::Locale;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct LocaleChoice {
    locale: Locale,
}

/// Switches the interface language, and remembers it on the account so emails follow it too.
pub async fn update(session: Session, auth: Auth<User>, Valid(form): Valid<LocaleChoice>) -> laravel::Result<Redirect> {
    session.put("locale", form.locale);

    if let Some(mut user) = auth.user().await? {
        update!(user {
            locale: Some(form.locale)
        })
        .await?;
    }

    let language = match form.locale {
        Locale::En => "English",
        Locale::Id => "Bahasa Indonesia",
    };
    Toast::info("Language changed")
        .description("CrabHunt now speaks :language.")
        .with("language", language)
        .flash()?;

    Ok(Redirect::back())
}
