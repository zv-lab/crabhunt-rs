use laravel::auth::social::{self, Driver, Profile, Tokens};

use crate::config::services::OidcConfig;

/// Signs people in through any OpenID Connect provider's standard endpoints.
pub struct Oidc {
    authorize_url: String,
    token_url: String,
    userinfo_url: String,
}

impl From<&OidcConfig> for Oidc {
    fn from(config: &OidcConfig) -> Self {
        Self {
            authorize_url: config.authorize_url.clone(),
            token_url: config.token_url.clone(),
            userinfo_url: config.userinfo_url.clone(),
        }
    }
}

impl Driver for Oidc {
    fn authorize_url(&self) -> String {
        self.authorize_url.clone()
    }

    fn token_url(&self) -> String {
        self.token_url.clone()
    }

    fn scopes(&self) -> &[&str] {
        &["openid", "profile", "email"]
    }

    async fn user(&self, tokens: &Tokens<'_>) -> Result<Profile, social::Error> {
        tokens.user_info(&self.userinfo_url).await
    }
}
