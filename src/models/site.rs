use laravel::model::model;
use laravel::time::Timestamp;

use crate::i18n::Locale;

/// The installation's own settings, chosen in the setup wizard. There is one row.
#[model]
pub struct Site {
    pub id: i64,
    pub name: String,
    /// The language for visitors whose browser asks for none we offer.
    pub locale: Locale,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl Site {
    pub async fn current() -> laravel::Result<Option<Self>> {
        Self::query().order_by(Self::id.asc()).first().await
    }
}
