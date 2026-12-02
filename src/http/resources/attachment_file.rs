use std::collections::HashMap;

use laravel::time::Timestamp;
use serde::Serialize;

use crate::models::{Attachment, Issue, Project, ProjectMember, Role, User};

/// An attachment as the issue page lists it, with the URL that serves the file.
#[derive(Serialize)]
pub struct AttachmentFile {
    id: i64,
    name: String,
    mime: String,
    size: i64,
    url: String,
    can_delete: bool,
    created_at: Timestamp,
}

impl AttachmentFile {
    /// The issue's own files, and the files of each comment keyed by the comment's id.
    pub async fn for_issue(
        project: &Project,
        issue: &Issue,
        viewer: &User,
    ) -> laravel::Result<(Vec<Self>, HashMap<i64, Vec<Self>>)> {
        let manages = ProjectMember::role_in(project.id, viewer.id).await? == Some(Role::Manager);
        let attachments = Attachment::query()
            .filter(Attachment::issue_id.eq(issue.id))
            .order_by(Attachment::id)
            .get()
            .await?;

        let mut own = Vec::new();
        let mut by_comment: HashMap<i64, Vec<Self>> = HashMap::new();
        for attachment in attachments {
            let can_delete = manages || attachment.is_by(viewer);
            let comment_id = attachment.comment_id;
            let file = Self::new(project, issue, attachment, can_delete);
            match comment_id {
                Some(comment_id) => by_comment.entry(comment_id).or_default().push(file),
                None => own.push(file),
            }
        }

        Ok((own, by_comment))
    }

    pub fn new(project: &Project, issue: &Issue, attachment: Attachment, can_delete: bool) -> Self {
        Self {
            url: format!(
                "/projects/{}/issues/{}/attachments/{}",
                project.key, issue.number, attachment.id
            ),
            id: attachment.id,
            name: attachment.name,
            mime: attachment.mime,
            size: attachment.size,
            can_delete,
            created_at: attachment.created_at,
        }
    }
}
