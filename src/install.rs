//! CrabHunt's setup wizard: LavaCrab SetupKit's built-in steps, then naming the site and creating
//! the first account.

use laravel::model::create;
use laravel::validation::{Validate, ValidationError};
use lavacrab_setupkit::{Context, Driver, Field, Input, Rejection, SetupKit, Step, Width, async_trait};

use crate::i18n::Locale;
use crate::models::{Site, User};

const LOGO: &str = r#"<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20v-9"/><path d="M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z"/><path d="M14.12 3.88 16 2"/><path d="M21 21a4 4 0 0 0-3.81-4"/><path d="M21 5a4 4 0 0 1-3.55 3.97"/><path d="M22 13h-4"/><path d="M3 21a4 4 0 0 1 3.81-4"/><path d="M3 5a4 4 0 0 0 3.55 3.97"/><path d="M6 13H2"/><path d="m8 2 1.88 1.88"/><path d="M9 7.13V6a3 3 0 1 1 6 0v1.13"/></svg>"#;

pub fn installer() -> SetupKit {
    SetupKit::new("CrabHunt")
        .logo(LOGO)
        .database([Driver::Postgres])
        .step(SiteSettings)
        .step(FirstAccount)
        .translations("id", include_str!("../lang/id.json"))
        .version(env!("CARGO_PKG_VERSION"))
        .footer("© :year CrabHunt contributors")
        .home("/login")
}

/// Names the site and picks the language visitors see first.
pub struct SiteSettings;

#[async_trait]
impl Step for SiteSettings {
    fn key(&self) -> &'static str {
        "site"
    }

    fn title(&self) -> &'static str {
        "Site"
    }

    fn description(&self) -> &'static str {
        "The name your team sees in the sidebar, page titles and emails."
    }

    fn action(&self) -> &'static str {
        "Save site settings"
    }

    fn done(&self) -> &'static str {
        "Site settings saved"
    }

    async fn fields(&self, context: &Context) -> laravel::Result<Vec<Field>> {
        let site = Site::current().await?;
        let locale = match &site {
            Some(site) => site.locale,
            None => Locale::parse(context.locale()).unwrap_or_default(),
        };

        Ok(vec![
            Field::text("name", "Site name")
                .value(site.map_or_else(|| "CrabHunt".to_owned(), |site| site.name))
                .help("Such as your company or team, for example Acme Bugs."),
            Field::select("locale", "Default language", context.locales())
                .value(locale.code())
                .help("Used until a visitor picks a language of their own."),
        ])
    }

    async fn is_complete(&self, _context: &Context) -> laravel::Result<bool> {
        Ok(Site::current().await?.is_some())
    }

    async fn run(&self, _context: &Context, input: &Input) -> Result<(), Rejection> {
        let name = input.required("name")?;
        if name.chars().count() > 60 {
            return Err(Rejection::field("name", "Keep the name under :max characters.").with("max", 60));
        }
        let locale = Locale::parse(input.get("locale"))
            .ok_or_else(|| Rejection::field("locale", "Choose one of the listed languages."))?;

        match Site::current().await? {
            Some(mut site) => {
                laravel::model::update!(site { name, locale }).await?;
            }
            None => {
                create!(Site { name, locale }).await?;
            }
        }

        Ok(())
    }
}

/// Creates the first account, with the same rules as signing up.
pub struct FirstAccount;

#[derive(Validate)]
struct Account {
    #[validate(required, max_length(255))]
    name: String,
    #[validate(required, email, unique(User::email))]
    email: String,
    #[validate(required, password, confirmed)]
    password: String,
    password_confirmation: String,
}

#[async_trait]
impl Step for FirstAccount {
    fn key(&self) -> &'static str {
        "account"
    }

    fn title(&self) -> &'static str {
        "Your account"
    }

    fn description(&self) -> &'static str {
        "You'll sign in with this account, then create the first project and invite your team."
    }

    fn action(&self) -> &'static str {
        "Create account"
    }

    fn done(&self) -> &'static str {
        "Your account is ready"
    }

    async fn fields(&self, _context: &Context) -> laravel::Result<Vec<Field>> {
        Ok(vec![
            Field::text("name", "Name").autocomplete("name"),
            Field::email("email", "Email"),
            Field::password("password", "Password")
                .help("At least 8 characters.")
                .width(Width::Half),
            Field::password("password_confirmation", "Confirm password").width(Width::Half),
        ])
    }

    async fn is_complete(&self, _context: &Context) -> laravel::Result<bool> {
        Ok(User::query().exists().await?)
    }

    async fn run(&self, context: &Context, input: &Input) -> Result<(), Rejection> {
        let account = Account {
            name: input.get("name").to_owned(),
            email: input.get("email").to_lowercase(),
            password: input.get("password").to_owned(),
            password_confirmation: input.get("password_confirmation").to_owned(),
        };

        match account.validate().await {
            Ok(()) => {}
            Err(ValidationError::Invalid(errors)) => {
                let mut rejection = Rejection::default();
                for (field, messages) in errors.errors() {
                    let field = match field.as_ref() {
                        "name" => "name",
                        "email" => "email",
                        "password_confirmation" => "password_confirmation",
                        _ => "password",
                    };
                    if let Some(message) = messages.first() {
                        rejection = rejection.and_field(field, message.to_string());
                    }
                }
                return Err(rejection);
            }
            Err(ValidationError::Failed(error)) => return Err(error.into()),
        }

        create!(User {
            name: &account.name,
            email: &account.email,
            password: &account.password,
            email_verified_at: laravel::now(),
            locale: Locale::parse(context.locale()),
        })
        .await?;

        Ok(())
    }
}
