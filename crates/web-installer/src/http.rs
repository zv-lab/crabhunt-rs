use std::collections::{BTreeMap, HashMap};
use std::sync::Arc;

use laravel::container::{Inject, Registrar};
use laravel::cookie::{Cookie, SameSite};
use laravel::db::Migrations as MigrationSet;
use laravel::http::{Next, middleware};
use laravel::prelude::*;
use laravel::routing::Router;
use laravel::view::minijinja::value::Kwargs;
use serde::Serialize;

use crate::step::{Check, Context, Field, FieldKind, Input, Rejection, Step};
use crate::{Installer, gate};

const TOKEN_COOKIE: &str = "installer_token";
const LOCALE_COOKIE: &str = "installer_locale";

pub(crate) fn register(installer: &Installer, app: &mut Registrar) {
    // Outside the `web` group: the session, its cookies and its CSRF token live in a database that
    // may not exist yet. The setup token and a same-origin check guard these routes instead.
    app.routing().routes(routes);
    app.routing().assets("installer", laravel::embed!("public"));
    app.views().namespace("installer", laravel::embed!("resources/views"));

    let translations = installer.inner.translations.clone();
    app.views().minijinja(move |environment| {
        let translations = translations.clone();
        environment.add_filter("t", move |text: String, locale: String, params: Kwargs| {
            let params: BTreeMap<String, String> = params
                .args()
                .filter_map(|name| Some((name.to_owned(), params.get::<String>(name).ok()?)))
                .collect();
            translations.translate(&locale, &text, &params)
        });
    });

    app.middleware().prepend(until_installed);
}

fn routes(route: &mut Router) {
    route.prefix("/install").group(|route| {
        route.get("/", welcome);
        route.post("/", unlock);
        route.get("/finish", finish);
        route.get("/{step}", show);
        route.post("/{step}", submit);
    });
}

/// Sends every page to the wizard until setup finishes, then keeps the wizard closed.
#[middleware]
pub async fn until_installed(installer: Inject<Installer>, request: Request, next: Next) -> Response {
    let path = request.path().to_owned();
    let in_wizard = path == "/install" || path.starts_with("/install/");

    if installer.inner.is_installed() {
        if in_wizard {
            return Redirect::to(installer.inner.home.as_str()).into_response();
        }
        return next.run(request).await;
    }

    let allowed = in_wizard
        || ["/vendor/installer/", "/build/"]
            .iter()
            .any(|prefix| path.starts_with(prefix))
        || ["/up", "/favicon.ico", "/robots.txt"].contains(&path.as_str());
    if allowed {
        return next.run(request).await;
    }

    if request.method() == "GET" && !request.wants_json() {
        return Redirect::to("/install").into_response();
    }

    (
        StatusCode::SERVICE_UNAVAILABLE,
        Json(serde_json::json!({ "message": "The application isn't installed yet." })),
    )
        .into_response()
}

/// The visitor's wizard language: the one they picked, else their browser's, else the first.
fn locale_of(installer: &Installer, request: &Request) -> String {
    let locales = &installer.inner.locales;
    let supported = |code: &str| {
        locales
            .iter()
            .find(|(known, _)| known.eq_ignore_ascii_case(code))
            .map(|(code, _)| code.clone())
    };

    request
        .cookie(LOCALE_COOKIE)
        .and_then(|code| supported(&code))
        .or_else(|| {
            request
                .header("accept-language")
                .unwrap_or_default()
                .split(',')
                .filter_map(|tag| tag.split([';', '-']).next())
                .find_map(|language| supported(language.trim()))
        })
        .unwrap_or_else(|| locales[0].0.clone())
}

fn has_token(installer: &Installer, request: &Request) -> bool {
    request
        .cookie(TOKEN_COOKIE)
        .is_some_and(|token| gate::verify(&installer.inner.runtime().storage, &token))
}

/// Browsers mark cross-site form posts; refuse them as CSRF protection would.
fn same_origin(request: &Request) -> bool {
    match request.header("sec-fetch-site") {
        Some(site) => matches!(site, "same-origin" | "none"),
        None => match (request.header("origin"), request.header("host")) {
            (Some(origin), Some(host)) => origin.split_once("://").is_some_and(|(_, rest)| rest == host),
            _ => true,
        },
    }
}

fn cookie(name: &'static str, value: String) -> Cookie {
    Cookie::new(name, value)
        .path("/install")
        .same_site(SameSite::Strict)
        .http_only(true)
        .max_age(1.days())
}

/// Reads an `application/x-www-form-urlencoded` body.
fn form(request: &Request) -> HashMap<String, String> {
    let body = request.content().map(|content| content.to_vec()).unwrap_or_default();
    let decode = |text: &str| {
        percent_encoding::percent_decode_str(&text.replace('+', " "))
            .decode_utf8_lossy()
            .into_owned()
    };

    String::from_utf8_lossy(&body)
        .split('&')
        .filter(|pair| !pair.is_empty())
        .map(|pair| {
            let (name, value) = pair.split_once('=').unwrap_or((pair, ""));
            (decode(name), decode(value))
        })
        .collect()
}

fn context(installer: &Installer, request: &Request, migrations: &MigrationSet) -> Context {
    Context {
        installer: installer.clone(),
        locale: locale_of(installer, request),
        migrations: migrations.by_name().into_keys().collect(),
    }
}

/// The first step that isn't complete yet, by index.
async fn first_incomplete(steps: &[Arc<dyn Step>], context: &Context) -> laravel::Result<Option<usize>> {
    for (index, step) in steps.iter().enumerate() {
        if !step.is_complete(context).await? {
            return Ok(Some(index));
        }
    }

    Ok(None)
}

fn step_url(step: &dyn Step) -> String {
    format!("/install/{}", step.key())
}

#[derive(Serialize)]
struct Layout {
    name: String,
    accent: String,
    logo: Option<&'static str>,
    locale: String,
    locales: Vec<(String, String)>,
    progress: Vec<Progress>,
}

#[derive(Serialize)]
struct Progress {
    title: String,
    url: String,
    state: &'static str,
}

fn layout(context: &Context, steps: &[Arc<dyn Step>], current: Option<usize>, done_until: usize) -> Layout {
    let inner = &context.installer.inner;

    Layout {
        name: inner.name.clone(),
        accent: inner.accent.clone(),
        logo: inner.logo,
        locale: context.locale.clone(),
        locales: inner.locales.clone(),
        progress: steps
            .iter()
            .enumerate()
            .map(|(index, step)| Progress {
                title: context.translate(step.title()),
                url: step_url(step.as_ref()),
                state: if Some(index) == current {
                    "current"
                } else if index < done_until {
                    "done"
                } else {
                    "upcoming"
                },
            })
            .collect(),
    }
}

#[derive(Serialize)]
struct WelcomePage {
    #[serde(flatten)]
    layout: Layout,
    needs_token: bool,
    error: Option<String>,
    token_hint: String,
}

async fn welcome_page(
    installer: &Installer,
    context: &Context,
    needs_token: bool,
    error: Option<String>,
) -> laravel::Result<Response> {
    let steps = installer.inner.steps();
    let done_until = first_incomplete(&steps, context).await?.unwrap_or(steps.len());

    let page = WelcomePage {
        layout: layout(context, &steps, None, done_until),
        needs_token,
        token_hint: format!("{} installer:token", binary_name()),
        error,
    };
    let status = if page.error.is_some() {
        StatusCode::UNPROCESSABLE_ENTITY
    } else {
        StatusCode::OK
    };

    Ok(view("installer::welcome", page).with_status(status).into_response())
}

fn binary_name() -> String {
    std::env::current_exe()
        .ok()
        .and_then(|path| path.file_stem().map(|stem| stem.to_string_lossy().into_owned()))
        .map_or_else(|| "./app".to_owned(), |name| format!("./{name}"))
}

#[laravel::query]
pub struct WelcomeOptions {
    lang: Option<String>,
}

/// `GET /install`: pick a language and enter the setup token. An application that was set up
/// some other way finishes here without either.
pub async fn welcome(
    installer: Inject<Installer>,
    migrations: Inject<MigrationSet>,
    Query(options): Query<WelcomeOptions>,
    request: Request,
) -> laravel::Result<Response> {
    let mut context = context(&installer, &request, &migrations);
    let steps = installer.inner.steps();

    if first_incomplete(&steps, &context).await?.is_none() {
        installer.inner.mark_installed()?;
        return Ok(Redirect::to(installer.inner.home.as_str()).into_response());
    }

    // `?lang=id` switches the wizard's language without JavaScript.
    let chosen = options
        .lang
        .and_then(|code| installer.inner.locales.iter().find(|(known, _)| *known == code))
        .map(|(code, _)| code.clone());
    if let Some(locale) = &chosen {
        context.locale.clone_from(locale);
    }

    let page = welcome_page(&installer, &context, !has_token(&installer, &request), None).await?;

    Ok(match chosen {
        Some(locale) => page.with_cookie(cookie(LOCALE_COOKIE, locale)),
        None => page,
    })
}

/// `POST /install`: remembers the language and the token, then starts the first open step.
pub async fn unlock(
    installer: Inject<Installer>,
    migrations: Inject<MigrationSet>,
    request: Request,
) -> laravel::Result<Response> {
    if !same_origin(&request) {
        laravel::abort!(403);
    }

    let input = form(&request);
    let context = context(&installer, &request, &migrations);
    let locale = context.locale.clone();

    let token = match input.get("token").map(String::as_str) {
        Some(token) if !token.is_empty() => token.to_owned(),
        _ => request.cookie(TOKEN_COOKIE).unwrap_or_default(),
    };
    if !gate::verify(&installer.inner.runtime().storage, &token) {
        let message = context.translate("That setup token doesn't match.");
        return Ok(welcome_page(&installer, &context, true, Some(message))
            .await?
            .with_cookie(cookie(LOCALE_COOKIE, locale)));
    }

    let steps = installer.inner.steps();
    let next = match first_incomplete(&steps, &context).await? {
        Some(index) => step_url(steps[index].as_ref()),
        None => "/install/finish".to_owned(),
    };

    Ok(Redirect::to(next)
        .with_cookie(cookie(TOKEN_COOKIE, token.trim().to_owned()))
        .with_cookie(cookie(LOCALE_COOKIE, locale))
        .into_response())
}

#[derive(Serialize)]
struct StepPage {
    #[serde(flatten)]
    layout: Layout,
    key: &'static str,
    number: usize,
    steps: usize,
    title: String,
    description: String,
    action: String,
    complete: bool,
    next_url: String,
    checks: Vec<CheckView>,
    fields: Vec<FieldView>,
    error: Option<String>,
    error_detail: Option<String>,
}

#[derive(Serialize)]
struct CheckView {
    label: String,
    detail: Option<String>,
    passed: bool,
}

#[derive(Serialize)]
struct FieldView {
    name: &'static str,
    label: String,
    kind: FieldKind,
    value: String,
    help: Option<String>,
    required: bool,
    autocomplete: Option<&'static str>,
    options: Vec<(String, String)>,
    error: Option<String>,
}

/// Finds the step at `key`, or where the visitor should be instead.
async fn locate(
    installer: &Installer,
    context: &Context,
    key: &str,
) -> laravel::Result<Result<(usize, Vec<Arc<dyn Step>>, usize), Response>> {
    let steps = installer.inner.steps();
    let Some(index) = steps.iter().position(|step| step.key() == key) else {
        laravel::abort!(404);
    };

    // Steps open in order, so the tables never come before the database.
    let open = first_incomplete(&steps, context).await?.unwrap_or(steps.len());
    if index > open {
        return Ok(Err(Redirect::to(step_url(steps[open].as_ref())).into_response()));
    }

    Ok(Ok((index, steps, open)))
}

async fn render_step(
    context: &Context,
    steps: &[Arc<dyn Step>],
    index: usize,
    open: usize,
    input: Option<&Input>,
    rejection: Option<Rejection>,
) -> laravel::Result<Response> {
    let step = &steps[index];
    let inner = &context.installer.inner;
    let rejection = rejection.unwrap_or_default();
    let translate_with = |text: &str| inner.translations.translate(&context.locale, text, &rejection.params);

    let complete = index < open;
    let checks: Vec<Check> = step.checks(context).await?;
    let fields: Vec<Field> = step.fields(context).await?;

    let page = StepPage {
        layout: layout(context, steps, Some(index), open),
        key: step.key(),
        number: index + 1,
        steps: steps.len(),
        title: context.translate(step.title()),
        description: context.translate(step.description()),
        action: context.translate(step.action()),
        complete,
        next_url: steps
            .get(index + 1)
            .map_or_else(|| "/install/finish".to_owned(), |next| step_url(next.as_ref())),
        checks: checks
            .into_iter()
            .map(|check| CheckView {
                label: context.translate(&check.label),
                detail: check.detail,
                passed: check.passed,
            })
            .collect(),
        fields: fields
            .into_iter()
            .map(|field| FieldView {
                name: field.name,
                label: context.translate(field.label),
                kind: field.kind,
                // Passwords never travel back to the browser.
                value: match (field.kind, input) {
                    (FieldKind::Password, _) => String::new(),
                    (_, Some(input)) => input.get(field.name).to_owned(),
                    (_, None) => field.value,
                },
                help: field.help.map(|help| context.translate(help)),
                required: field.required,
                autocomplete: field.autocomplete,
                options: field
                    .options
                    .into_iter()
                    .map(|(value, label)| (value, context.translate(&label)))
                    .collect(),
                error: rejection.fields.get(field.name).map(|message| translate_with(message)),
            })
            .collect(),
        error: rejection.message.as_deref().map(translate_with),
        error_detail: rejection.detail.clone(),
    };

    let status = if page.error.is_some() || page.fields.iter().any(|field| field.error.is_some()) {
        StatusCode::UNPROCESSABLE_ENTITY
    } else {
        StatusCode::OK
    };

    Ok(view("installer::step", page).with_status(status).into_response())
}

/// `GET /install/{step}`
pub async fn show(
    installer: Inject<Installer>,
    migrations: Inject<MigrationSet>,
    Params(key): Params<String>,
    request: Request,
) -> laravel::Result<Response> {
    if !has_token(&installer, &request) {
        return Ok(Redirect::to("/install").into_response());
    }

    let context = context(&installer, &request, &migrations);
    match locate(&installer, &context, &key).await? {
        Ok((index, steps, open)) => render_step(&context, &steps, index, open, None, None).await,
        Err(redirect) => Ok(redirect),
    }
}

/// `POST /install/{step}`: runs the step, then moves on to the next open one.
pub async fn submit(
    installer: Inject<Installer>,
    migrations: Inject<MigrationSet>,
    Params(key): Params<String>,
    request: Request,
) -> laravel::Result<Response> {
    if !has_token(&installer, &request) {
        return Ok(Redirect::to("/install").into_response());
    }
    if !same_origin(&request) {
        laravel::abort!(403);
    }

    let context = context(&installer, &request, &migrations);
    let (index, steps, open) = match locate(&installer, &context, &key).await? {
        Ok(found) => found,
        Err(redirect) => return Ok(redirect),
    };

    let input = Input::new(form(&request));
    if let Err(rejection) = steps[index].run(&context, &input).await {
        return render_step(&context, &steps, index, open, Some(&input), Some(rejection)).await;
    }

    let next = match first_incomplete(&steps, &context).await? {
        Some(next) => step_url(steps[next].as_ref()),
        None => "/install/finish".to_owned(),
    };

    Ok(Redirect::to(next).into_response())
}

#[derive(Serialize)]
struct DonePage {
    #[serde(flatten)]
    layout: Layout,
    home: String,
    restart: bool,
}

/// `GET /install/finish`: once every step is complete, closes the wizard for good.
pub async fn finish(
    installer: Inject<Installer>,
    migrations: Inject<MigrationSet>,
    request: Request,
) -> laravel::Result<Response> {
    if !has_token(&installer, &request) {
        return Ok(Redirect::to("/install").into_response());
    }

    let context = context(&installer, &request, &migrations);
    let steps = installer.inner.steps();
    if let Some(index) = first_incomplete(&steps, &context).await? {
        return Ok(Redirect::to(step_url(steps[index].as_ref())).into_response());
    }

    installer.inner.mark_installed()?;

    let page = DonePage {
        layout: layout(&context, &steps, None, steps.len()),
        home: installer.inner.home.clone(),
        restart: !installer.inner.drivers.is_empty(),
    };

    Ok(view("installer::done", page)
        .into_response()
        .without_cookie(Cookie::new(TOKEN_COOKIE, "").path("/install")))
}
