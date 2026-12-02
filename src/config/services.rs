use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct Sentry {
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,
}

/// An OpenID Connect identity provider, such as Zitadel, Keycloak, Authentik, or Okta.
#[derive(Debug, Clone, Section)]
pub struct OidcConfig {
    #[env("OIDC_NAME", default = "SSO")]
    pub name: String,
    #[env("OIDC_AUTHORIZE_URL", default = "")]
    pub authorize_url: String,
    #[env("OIDC_TOKEN_URL", default = "")]
    pub token_url: String,
    #[env("OIDC_USERINFO_URL", default = "")]
    pub userinfo_url: String,
    #[env("OIDC_CLIENT_ID")]
    pub client_id: Option<String>,
    #[env("OIDC_CLIENT_SECRET")]
    pub client_secret: Option<String>,
}

impl OidcConfig {
    /// The framework only serves the provider's routes once both credentials are set.
    pub fn enabled(&self) -> bool {
        self.client_id.is_some() && self.client_secret.is_some()
    }
}
