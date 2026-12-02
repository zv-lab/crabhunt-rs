//! Welcome: thanks people when they report an issue, and again when it's resolved.
//!
//! A small, complete example of a CrabHunt plugin built on LavaCrab PluginKit. It listens for two
//! events, posts comments through the `issues.comment` action and keeps a note of whom it has
//! greeted in its own storage. See README.md for how to build and upload it.

use lavacrab_plugin_sdk::{Event, Manifest, Plugin, Setting, actions, settings, storage};
use serde::Deserialize;
use serde_json::json;

const DEFAULT_GREETING: &str =
    "Thanks for reporting this, :name! It's filed as :issue and someone from the :project team will take a look soon.";
const DEFAULT_THANKS: &str = "Good news, :name: :issue is resolved. Thanks again for reporting it!";

/// What CrabHunt sends with `issue.created` and `issue.moved`; only the fields used here.
#[derive(Deserialize)]
struct IssueEvent {
    project: Project,
    issue: Issue,
    /// The status the issue left, for `issue.moved`.
    from: Option<String>,
}

#[derive(Deserialize)]
struct Project {
    name: String,
}

#[derive(Deserialize)]
struct Issue {
    id: i64,
    reference: String,
    title: String,
    status: String,
    reporter: Option<Person>,
}

#[derive(Deserialize)]
struct Person {
    id: i64,
    name: String,
}

struct Welcome;

impl Plugin for Welcome {
    fn manifest() -> Manifest {
        Manifest::new(
            "welcome",
            "Welcome",
            env!("CARGO_PKG_VERSION"),
            "Thank people with a comment when they report an issue, and again when it's resolved, in words you choose.",
        )
        .author("CrabHunt")
        .setting(
            Setting::textarea("greeting", "Welcome message")
                .default(DEFAULT_GREETING)
                .required()
                .max_length(1000)
                .help(":name, :issue, :title and :project become the reporter's name, the reference, the title and the project."),
        )
        .setting(
            Setting::toggle("first_reports_only", "Only welcome first-time reporters")
                .help("People who have reported before get no welcome comment."),
        )
        .setting(
            Setting::toggle("thank_when_resolved", "Thank the reporter when it's resolved")
                .default(true)
                .help("Posts the message below when the issue moves to Resolved."),
        )
        .setting(
            Setting::textarea("thanks", "Resolved message")
                .default(DEFAULT_THANKS)
                .max_length(1000)
                .help("The same words as above work here."),
        )
        .event("issue.created")
        .event("issue.moved")
        .capability("issues.comment")
        .capability("storage")
    }

    fn on_event(event: Event) -> Result<(), String> {
        let happened: IssueEvent = event.json()?;
        let Some(reporter) = &happened.issue.reporter else {
            return Ok(());
        };

        if event.is("issue.created") {
            welcome(&happened, reporter)
        } else if event.is("issue.moved") && was_resolved(&happened) && settings::flag("thank_when_resolved") {
            comment(
                &happened,
                reporter,
                &or_default(settings::text("thanks"), DEFAULT_THANKS),
            )
        } else {
            Ok(())
        }
    }
}

/// Greets the reporter, unless only first reports are welcomed and they've reported before.
fn welcome(happened: &IssueEvent, reporter: &Person) -> Result<(), String> {
    let seen = format!("reporter:{}", reporter.id);
    let returning = storage::get(&seen).is_some();
    storage::set(&seen, "1")?;

    if returning && settings::flag("first_reports_only") {
        return Ok(());
    }

    comment(
        happened,
        reporter,
        &or_default(settings::text("greeting"), DEFAULT_GREETING),
    )
}

fn was_resolved(happened: &IssueEvent) -> bool {
    happened.issue.status == "resolved" && happened.from.as_deref() != Some("resolved")
}

fn comment(happened: &IssueEvent, reporter: &Person, template: &str) -> Result<(), String> {
    let body = template
        .replace(":name", &reporter.name)
        .replace(":issue", &happened.issue.reference)
        .replace(":title", &happened.issue.title)
        .replace(":project", &happened.project.name);

    actions::call("issues.comment", &json!({ "issue": happened.issue.id, "body": body }))?;

    Ok(())
}

fn or_default(text: String, default: &str) -> String {
    if text.trim().is_empty() {
        default.to_owned()
    } else {
        text
    }
}

lavacrab_plugin_sdk::plugin!(Welcome);
