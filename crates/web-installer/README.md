# laravel-web-installer

A WordPress-style setup wizard for [Laravel for Rust](https://github.com/laravel/rust-framework) applications. On a fresh copy, every page leads to `/install`, where the person setting it up:

1. picks a language and enters the setup token the server printed to its log,
2. passes the requirements checks (writable `.env` and storage, an `APP_KEY`, generated if missing),
3. enters database credentials, which are tested, written to `.env`, and used right away without a restart,
4. creates the tables by running the application's migrations,
5. completes the application's own steps, such as naming the site or creating the first account.

Once every step is complete, the installer writes `storage/installer/installed.json`, forgets the token, and `/install` is closed for good.

The wizard is server-rendered with MiniJinja and one embedded stylesheet, so it works before any frontend build or database exists. It runs outside the `web` middleware group, because sessions may live in a database that isn't there yet; the setup token and a same-origin check protect its forms instead.

## Usage

```rust
use web_installer::{Driver, Installer};

Application::configure().with_providers(|providers| {
    providers.add(
        Installer::new("Acme")
            .logo(include_str!("../resources/logo.svg"))
            .accent("#2f5ff0")
            .database([Driver::Postgres])
            .step(CreateAccount)
            .translations("id", include_str!("../lang/id.json"))
            .home("/login"),
    );
})
```

The application must enable the `laravel-rust` features for the drivers it offers, such as `database-postgres`, and the `minijinja` feature.

### Steps

A step is complete when its `is_complete` says so, so the wizard always resumes at the first open step, and an application that was set up by hand only sees what's missing.

```rust
use web_installer::{Context, Field, Input, Rejection, Step, async_trait};

pub struct CreateAccount;

#[async_trait]
impl Step for CreateAccount {
    fn key(&self) -> &'static str { "account" }
    fn title(&self) -> &'static str { "Your account" }
    fn description(&self) -> &'static str { "You'll sign in with this account." }
    fn action(&self) -> &'static str { "Create account" }

    async fn fields(&self, _context: &Context) -> laravel::Result<Vec<Field>> {
        Ok(vec![Field::email("email", "Email"), Field::password("password", "Password")])
    }

    async fn is_complete(&self, _context: &Context) -> laravel::Result<bool> {
        Ok(User::query().exists().await?)
    }

    async fn run(&self, _context: &Context, input: &Input) -> Result<(), Rejection> {
        let email = input.required("email")?;
        // Create the user...
        Ok(())
    }
}
```

Titles, labels, help and messages are English text that the wizard translates with the catalogs given to `translations`. A rejection's `:placeholders` are filled from `Rejection::with`.

### Translations

The installer ships English and Indonesian. Add a language with `locales` and a catalog of `{"English": "Translation"}` pairs for it.

## Configuration

| Variable | Default | |
| --- | --- | --- |
| `INSTALLER_ENABLED` | `true`, or `false` in the `testing` environment | Turns the wizard on or off |
| `INSTALLER_STORAGE` | `storage/installer` | Where the token and the installed marker live |
| `INSTALLER_ENV_FILE` | `.env` | The environment file the wizard edits |

The token is also available with `./your-app installer:token` and `Installer::setup_token()`.

When `DATABASE_URL` comes from the server's environment rather than `.env`, the database step only checks that the database answers.

If the installer creates `.env` from `.env.example` at startup, restart the server once so settings such as its port and `APP_URL` apply.

Queue workers and other processes that started before setup keep their old database settings until they restart.
