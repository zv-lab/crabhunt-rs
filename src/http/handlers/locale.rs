use laravel::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "lowercase")]
pub enum Locale {
    #[default]
    En,
    Id,
}

impl Locale {
    /// The visitor's chosen locale, else the first supported one their browser asks for.
    pub fn of(request: &Request) -> Self {
        let chosen = request.session().ok().and_then(|session| session.get::<Self>("locale"));

        chosen.unwrap_or_else(|| {
            request
                .header("accept-language")
                .unwrap_or_default()
                .split(',')
                .filter_map(|tag| tag.split([';', '-']).next())
                .find_map(|language| Self::parse(language.trim()))
                .unwrap_or_default()
        })
    }

    fn parse(language: &str) -> Option<Self> {
        match language.to_ascii_lowercase().as_str() {
            "en" => Some(Self::En),
            "id" => Some(Self::Id),
            _ => None,
        }
    }
}

#[laravel::input]
#[validate(anyone)]
pub struct LocaleChoice {
    locale: Locale,
}

pub async fn update(session: Session, Valid(form): Valid<LocaleChoice>) -> Redirect {
    session.put("locale", form.locale);

    Redirect::back()
}
