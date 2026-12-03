use std::collections::HashMap;

use laravel::time::Timestamp;
use lavacrab_pluginkit::PluginKit;
use serde::Serialize;

use crate::http::resources::AttachmentFile;
use crate::models::{
    Comment, FieldChange, Issue, IssueCommit, Project, ProjectMember, Role, Status, StatusChange, User,
};

/// One entry in an issue's timeline: a comment, a status move, an edited field, or a commit that
/// mentions it.
#[derive(Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Activity {
    Comment {
        id: i64,
        user: Option<String>,
        /// The name of the plugin that posted it, for comments plugins post.
        plugin: Option<String>,
        body: String,
        attachments: Vec<AttachmentFile>,
        edited: bool,
        can_update: bool,
        can_delete: bool,
        created_at: Timestamp,
    },
    Status {
        id: i64,
        user: Option<String>,
        from: Status,
        to: Status,
        note: Option<String>,
        created_at: Timestamp,
    },
    Change {
        id: i64,
        user: Option<String>,
        field: String,
        old: Option<String>,
        new: Option<String>,
        created_at: Timestamp,
    },
    Commit {
        id: i64,
        /// The commit's author as the repository knows them, who may have no account here.
        user: Option<String>,
        sha: String,
        short_sha: String,
        message: String,
        url: Option<String>,
        /// The commit's page here.
        href: String,
        branch: Option<String>,
        closes: bool,
        /// Whether someone linked it by hand, who is then the entry's user.
        manual: bool,
        /// When the commit reached the issue, which is when the issue may have moved because of it.
        created_at: Timestamp,
    },
}

impl Activity {
    /// Everything that happened to the issue, oldest first, with what the viewer may do to each comment.
    pub async fn for_issue(
        issue: &Issue,
        viewer: &User,
        files: &mut HashMap<i64, Vec<AttachmentFile>>,
    ) -> laravel::Result<Vec<Self>> {
        let manages = ProjectMember::role_in(issue.project_id, viewer.id).await? == Some(Role::Manager);
        let name = |user: &Option<User>| user.as_ref().map(|user| user.name.clone());

        let comments = Comment::query()
            .filter(Comment::issue_id.eq(issue.id))
            .with(Comment::user)
            .get()
            .await?;
        let plugins = plugin_names(&comments).await?;
        let comments = comments.into_iter().map(|comment| Activity::Comment {
            id: comment.id,
            user: name(&comment.user),
            plugin: comment
                .plugin
                .as_ref()
                .map(|key| plugins.get(key).cloned().unwrap_or_else(|| key.clone())),
            edited: comment.edited(),
            can_update: comment.is_by(viewer),
            can_delete: comment.is_by(viewer) || manages,
            attachments: files.remove(&comment.id).unwrap_or_default(),
            body: comment.body,
            created_at: comment.created_at,
        });

        let moves = StatusChange::query()
            .filter(StatusChange::issue_id.eq(issue.id))
            .with(StatusChange::user)
            .get()
            .await?
            .into_iter()
            .map(|change| Activity::Status {
                id: change.id,
                user: name(&change.user),
                from: change.from_status,
                to: change.to_status,
                note: change.note,
                created_at: change.created_at,
            });

        let edits = FieldChange::query()
            .filter(FieldChange::issue_id.eq(issue.id))
            .with(FieldChange::user)
            .get()
            .await?
            .into_iter()
            .map(|change| Activity::Change {
                id: change.id,
                user: name(&change.user),
                field: change.field,
                old: change.old_value,
                new: change.new_value,
                created_at: change.created_at,
            });

        let key = Project::find_or_fail(issue.project_id).await?.key;
        let commits = IssueCommit::query()
            .filter(IssueCommit::issue_id.eq(issue.id))
            .with((IssueCommit::commit, IssueCommit::user))
            .get()
            .await?
            .into_iter()
            .map(|link| {
                let commit = &*link.commit;
                let manual = link.user_id.is_some();
                Activity::Commit {
                    id: link.id,
                    user: if manual {
                        name(&link.user)
                    } else {
                        Some(commit.author_name.clone())
                    },
                    short_sha: commit.short_sha().to_string(),
                    sha: commit.sha.clone(),
                    message: commit.message.clone(),
                    url: commit.url.clone(),
                    href: format!(
                        "/projects/{key}/repositories/{}/commits/{}",
                        commit.repository_id, commit.sha
                    ),
                    branch: commit.branch.clone(),
                    closes: link.closes,
                    manual,
                    created_at: link.created_at,
                }
            });

        let mut activity: Vec<Self> = comments.chain(moves).chain(edits).chain(commits).collect();
        activity.sort_by_key(|entry| entry.created_at());

        Ok(activity)
    }

    fn created_at(&self) -> Timestamp {
        match self {
            Activity::Comment { created_at, .. }
            | Activity::Status { created_at, .. }
            | Activity::Change { created_at, .. }
            | Activity::Commit { created_at, .. } => *created_at,
        }
    }
}

/// The names of the plugins that posted any of `comments`, by key; a plugin since removed keeps its key.
async fn plugin_names(comments: &[Comment]) -> laravel::Result<HashMap<String, String>> {
    if comments.iter().all(|comment| comment.plugin.is_none()) {
        return Ok(HashMap::new());
    }

    Ok(laravel::resolve::<PluginKit>()
        .await?
        .list()
        .await?
        .into_iter()
        .map(|plugin| (plugin.key, plugin.name))
        .collect())
}
