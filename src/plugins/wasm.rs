//! Plugins administrators upload as WebAssembly: the events CrabHunt sends them and the actions it
//! offers them.

use laravel::model::create;
use laravel::prelude::*;
use laravel::queue::{Queueable, job};
use lavacrab_pluginkit_wasm::{Call, WasmHost};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::http::handlers::issues;
use crate::models::{Category, Comment, Issue, Priority, Project, Severity, Status, User};

/// The longest comment a plugin may post, as for people.
const MAX_COMMENT: usize = 10_000;

pub fn host() -> WasmHost {
    WasmHost::new()
        .event(
            "issue.created",
            "Read every new issue: its project, title, description, fields and who reported it",
        )
        .event(
            "issue.moved",
            "Read every issue that moves to another status, and who moved it",
        )
        .event("issue.commented", "Read every new comment and the issue it's on")
        .action(
            "issues.comment",
            "Post comments on any issue, marked as written by the plugin",
            comment,
        )
}

/// What plugins learn about an issue when something happens to it.
#[derive(Debug, Serialize)]
pub struct IssueEvent {
    project: ProjectSummary,
    issue: IssueSummary,
    /// The person who acted.
    actor: Person,
    /// The status the issue left, for `issue.moved`.
    #[serde(skip_serializing_if = "Option::is_none")]
    from: Option<Status>,
    /// The new comment, for `issue.commented`.
    #[serde(skip_serializing_if = "Option::is_none")]
    comment: Option<CommentSummary>,
}

#[derive(Debug, Serialize)]
struct Person {
    id: i64,
    name: String,
}

impl From<&User> for Person {
    fn from(user: &User) -> Self {
        Self {
            id: user.id,
            name: user.name.clone(),
        }
    }
}

#[derive(Debug, Serialize)]
struct ProjectSummary {
    key: String,
    name: String,
}

#[derive(Debug, Serialize)]
struct IssueSummary {
    id: i64,
    number: i32,
    /// Such as `CRAB-12`.
    reference: String,
    title: String,
    description: Option<String>,
    category: Category,
    priority: Priority,
    severity: Severity,
    status: Status,
    /// Who reported it, unless their account was deleted.
    reporter: Option<Person>,
    url: String,
}

#[derive(Debug, Serialize)]
struct CommentSummary {
    id: i64,
    body: String,
}

impl IssueEvent {
    pub async fn new(project: &Project, issue: &Issue, actor: &User) -> laravel::Result<Self> {
        let reporter = if issue.reporter_id == actor.id {
            Some(Person::from(actor))
        } else {
            User::find(issue.reporter_id).await?.as_ref().map(Person::from)
        };

        Ok(Self {
            project: ProjectSummary {
                key: project.key.clone(),
                name: project.name.clone(),
            },
            issue: IssueSummary {
                id: issue.id,
                number: issue.number,
                reference: format!("{}-{}", project.key, issue.number),
                title: issue.title.clone(),
                description: issue.description.clone(),
                category: issue.category,
                priority: issue.priority,
                severity: issue.severity,
                status: issue.status,
                reporter,
                url: route!(issues::show, project, issue)?,
            },
            actor: Person::from(actor),
            from: None,
            comment: None,
        })
    }

    pub fn moved_from(mut self, status: Status) -> Self {
        self.from = Some(status);
        self
    }

    pub fn with_comment(mut self, comment: &Comment) -> Self {
        self.comment = Some(CommentSummary {
            id: comment.id,
            body: comment.body.clone(),
        });
        self
    }

    /// Queues the event for the plugins that listen for it, when any that is on does.
    pub async fn announce(self, event: &str) -> laravel::Result<()> {
        if !laravel::resolve::<WasmHost>().await?.is_heard(event).await? {
            return Ok(());
        }

        DeliverPluginEvent {
            event: event.to_owned(),
            payload: serde_json::to_value(self).map_err(|error| laravel::Error::msg(error.to_string()))?,
        }
        .dispatch()
        .await?;

        Ok(())
    }
}

/// Hands an event to the plugins that listen for it, away from the request that caused it.
#[derive(Queueable)]
pub struct DeliverPluginEvent {
    pub event: String,
    pub payload: Value,
}

#[job]
impl DeliverPluginEvent {
    async fn handle(self) -> laravel::Result<()> {
        laravel::resolve::<WasmHost>()
            .await?
            .emit(&self.event, &self.payload)
            .await?;

        Ok(())
    }
}

#[derive(Deserialize)]
struct NewComment {
    issue: i64,
    body: String,
}

/// `issues.comment`: posts `body` on the issue with the id `issue`, as the plugin.
async fn comment(call: Call) -> Result<Value, String> {
    let request: NewComment = serde_json::from_value(call.payload)
        .map_err(|error| format!("Send the issue's id as `issue` and the text as `body`: {error}"))?;
    let body = request.body.trim();
    if body.is_empty() {
        return Err("The comment is empty.".to_owned());
    }
    if body.chars().count() > MAX_COMMENT {
        return Err(format!("A comment may be at most {MAX_COMMENT} characters."));
    }
    let issue = Issue::find(request.issue)
        .await
        .map_err(|error| error.to_string())?
        .ok_or_else(|| format!("There's no issue with the id {}.", request.issue))?;

    let comment = create!(Comment {
        issue_id: issue.id,
        body: body.to_owned(),
        plugin: Some(call.plugin),
    })
    .await
    .map_err(|error| error.to_string())?;

    Ok(json!({ "id": comment.id }))
}
