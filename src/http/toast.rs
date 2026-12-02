use std::collections::BTreeMap;

use laravel::inertia;
use serde::Serialize;

/// A toast for the next page, flashed through Inertia so going back never shows it twice.
///
/// Titles, descriptions and parameter values are English text; the page translates them into the
/// reader's language, so the same toast works for everyone.
#[derive(Serialize)]
#[must_use]
pub struct Toast {
    #[serde(rename = "type")]
    kind: &'static str,
    title: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    description: Option<&'static str>,
    #[serde(skip_serializing_if = "BTreeMap::is_empty")]
    params: BTreeMap<&'static str, String>,
    #[serde(skip_serializing_if = "BTreeMap::is_empty")]
    terms: BTreeMap<&'static str, &'static str>,
}

impl Toast {
    fn new(kind: &'static str, title: &'static str) -> Self {
        Self {
            kind,
            title,
            description: None,
            params: BTreeMap::new(),
            terms: BTreeMap::new(),
        }
    }

    pub fn success(title: &'static str) -> Self {
        Self::new("success", title)
    }

    pub fn info(title: &'static str) -> Self {
        Self::new("info", title)
    }

    pub fn description(mut self, description: &'static str) -> Self {
        self.description = Some(description);
        self
    }

    /// Fills `:name` in the title and description.
    pub fn with(mut self, name: &'static str, value: impl ToString) -> Self {
        self.params.insert(name, value.to_string());
        self
    }

    /// Fills `:name` with an English term, such as a status, that the page translates too.
    pub fn term(mut self, name: &'static str, term: &'static str) -> Self {
        self.terms.insert(name, term);
        self
    }

    pub fn flash(self) -> laravel::Result<()> {
        inertia::flash("toast", self)
    }
}
