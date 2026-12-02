use std::collections::HashMap;
use std::sync::LazyLock;

use laravel::prelude::*;
use serde::{Deserialize, Serialize};

/// Indonesian translations keyed by their English text, shared with the frontend.
static INDONESIAN: LazyLock<HashMap<String, String>> =
    LazyLock::new(|| serde_json::from_str(include_str!("../lang/id.json")).expect("lang/id.json holds valid JSON"));

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "lowercase")]
pub enum Locale {
    #[default]
    En,
    Id,
}

impl Locale {
    /// The signed-in user's saved locale, else the visitor's choice this session, else their
    /// browser's, else the site's default.
    pub fn of(request: &Request, saved: Option<Self>, site: Option<Self>) -> Self {
        saved
            .or_else(|| request.session().ok().and_then(|session| session.get::<Self>("locale")))
            .unwrap_or_else(|| {
                request
                    .header("accept-language")
                    .unwrap_or_default()
                    .split(',')
                    .filter_map(|tag| tag.split([';', '-']).next())
                    .find_map(|language| Self::parse(language.trim()))
                    .or(site)
                    .unwrap_or_default()
            })
    }

    pub fn parse(language: &str) -> Option<Self> {
        match language.to_ascii_lowercase().as_str() {
            "en" => Some(Self::En),
            "id" => Some(Self::Id),
            _ => None,
        }
    }

    /// The code the frontend and `lang/` files use, such as `id`.
    pub fn code(self) -> &'static str {
        match self {
            Locale::En => "en",
            Locale::Id => "id",
        }
    }

    /// Translates English text, filling `:placeholders` by whole name, the same way the frontend does.
    pub fn trans(self, text: &str, replacements: &[(&str, &str)]) -> String {
        let message = match self {
            Locale::En => text,
            Locale::Id => INDONESIAN.get(text).map_or(text, String::as_str),
        };

        let mut out = String::with_capacity(message.len());
        let mut rest = message;
        while let Some(start) = rest.find(':') {
            out.push_str(&rest[..start]);
            let after = &rest[start + 1..];
            let end = after
                .find(|c: char| !(c.is_alphanumeric() || c == '_'))
                .unwrap_or(after.len());
            let name = &after[..end];
            match replacements.iter().find(|(key, _)| *key == name) {
                Some((_, value)) if !name.is_empty() => out.push_str(value),
                _ => {
                    out.push(':');
                    out.push_str(name);
                }
            }
            rest = &after[end..];
        }
        out.push_str(rest);

        out
    }
}

#[cfg(test)]
mod tests {
    use super::Locale;

    #[test]
    fn placeholders_are_filled_by_whole_name() {
        let text = Locale::En.trans(
            "Showing :from–:to of :total",
            &[("to", "20"), ("total", "25"), ("from", "1")],
        );

        assert_eq!(text, "Showing 1–20 of 25");
    }

    #[test]
    fn indonesian_falls_back_to_english_text() {
        assert_eq!(Locale::Id.trans("Notifications", &[]), "Notifikasi");
        let untranslated = "Not translated yet";
        assert_eq!(Locale::Id.trans(untranslated, &[]), untranslated);
    }
}
