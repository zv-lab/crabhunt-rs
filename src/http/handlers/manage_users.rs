use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::invalid;
use serde::Serialize;

use crate::http::toast::Toast;
use crate::models::{User, UserPolicy};

/// An account as the Manage pages show it.
#[derive(Serialize)]
pub(crate) struct Account {
    id: i64,
    name: String,
    email: String,
    is_admin: bool,
    disabled: bool,
    uses_sso: bool,
    created_at: Timestamp,
}

impl From<&User> for Account {
    fn from(user: &User) -> Self {
        Self {
            id: user.id,
            name: user.name.clone(),
            email: user.email.clone(),
            is_admin: user.is_admin,
            disabled: user.is_disabled(),
            uses_sso: user.provider.is_some(),
            created_at: user.created_at,
        }
    }
}

#[laravel::input]
#[validate(authorize(UserPolicy::manage))]
pub struct NewAccount {
    #[validate(required, max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email))]
    email: String,
    #[validate(required, password)]
    password: Password,
    #[serde(default)]
    is_admin: bool,
}

#[laravel::input]
#[validate(authorize(UserPolicy::manage))]
pub struct AccountChanges {
    #[validate(required, max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email, ignore = route("user")))]
    email: String,
    /// Left blank to keep the current password.
    #[validate(password)]
    password: Option<Password>,
    #[serde(default)]
    is_admin: bool,
    #[serde(default)]
    active: bool,
}

pub async fn index(Authenticated(admin): Authenticated<User>) -> laravel::Result<Page> {
    admin.authorize(UserPolicy::manage, ()).await?;

    let users = User::query().order_by(User::name).get().await?;
    let users: Vec<Account> = users.iter().map(Account::from).collect();

    Ok(inertia::render("Manage/Users/Index", props! { users }))
}

pub async fn create(Authenticated(admin): Authenticated<User>) -> laravel::Result<Page> {
    admin.authorize(UserPolicy::manage, ()).await?;

    Ok(inertia::render("Manage/Users/Create", props! {}))
}

pub async fn store(Valid(form): Valid<NewAccount>) -> laravel::Result<Redirect> {
    // An administrator vouches for the address, so single sign-on may link to it later.
    let user = create!(User {
        name: &form.name,
        email: &form.email,
        password: &form.password,
        email_verified_at: laravel::now(),
        is_admin: form.is_admin,
    })
    .await?;
    Toast::success("Account created")
        .description(":name can sign in with :email now.")
        .with("name", &user.name)
        .with("email", &user.email)
        .flash()?;

    Ok(redirect!(index))
}

pub async fn edit(Authenticated(admin): Authenticated<User>, user: User) -> laravel::Result<Page> {
    admin.authorize(UserPolicy::manage, ()).await?;

    Ok(inertia::render(
        "Manage/Users/Edit",
        props! { account => Account::from(&user), is_self => user.id == admin.id },
    ))
}

pub async fn update(
    Authenticated(admin): Authenticated<User>,
    mut user: User,
    Valid(form): Valid<AccountChanges>,
) -> laravel::Result<Redirect> {
    // Without this, an administrator could lock everyone out, themselves included.
    if user.id == admin.id && !form.is_admin {
        invalid!(is_admin => "You can't remove your own administrator access.");
    }
    if user.id == admin.id && !form.active {
        invalid!(active => "You can't turn off your own account.");
    }

    update!(user {
        name: &form.name,
        email: &form.email,
        is_admin: form.is_admin,
    })
    .await?;
    if form.active && user.is_disabled() {
        update!(user {
            disabled_at: None::<Timestamp>
        })
        .await?;
    } else if !form.active && !user.is_disabled() {
        update!(user {
            disabled_at: laravel::now()
        })
        .await?;
    }
    // A new password also signs the account out everywhere it is signed in.
    if let Some(password) = form.password.filter(|password| !password.as_str().is_empty()) {
        update!(user { password: &password }).await?;
    }

    Toast::success("Account saved")
        .description("Changes to :name are in effect.")
        .with("name", &user.name)
        .flash()?;

    Ok(redirect!(index))
}
