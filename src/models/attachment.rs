use laravel::auth::policy;
use laravel::http::UploadedFile;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::str;
use laravel::time::Timestamp;
use laravel::validation::invalid;

use crate::models::{Issue, ProjectMember, Role, User};

/// Formats identified by their contents, so a renamed file can't pass as one of them.
const DETECTED: [&str; 6] = [
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
    "application/pdf",
    "application/zip",
];

/// Plain-text formats carry no signature, so these are recognized by name and must read as UTF-8.
const TEXT_EXTENSIONS: [&str; 5] = ["txt", "log", "json", "csv", "md"];

/// A file attached to an issue, or to one of its comments.
#[model]
pub struct Attachment {
    pub id: i64,
    pub issue_id: i64,
    pub comment_id: Option<i64>,
    /// Empty once the uploader is deleted; the file stays with the issue.
    pub user_id: Option<i64>,
    /// The name the uploader's browser gave the file, for display and downloads only.
    pub name: String,
    pub path: String,
    pub mime: String,
    pub size: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub issue: BelongsTo<Issue>,
    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
}

/// An upload that passed the type check, with the type and extension it is stored under.
pub struct Upload {
    file: UploadedFile,
    mime: &'static str,
    extension: String,
}

impl Attachment {
    /// Accepts images, PDFs, zip archives and plain-text logs; anything else fails the `attachments` field.
    pub async fn check(files: Vec<UploadedFile>) -> laravel::Result<Vec<Upload>> {
        let mut uploads = Vec::with_capacity(files.len());

        for file in files {
            let detected = file
                .content_type()
                .and_then(|found| DETECTED.into_iter().find(|allowed| *allowed == found));

            let upload = match (detected, file.extension()) {
                (Some(mime), Some(extension)) => Upload {
                    extension: extension.to_string(),
                    mime,
                    file,
                },
                _ => {
                    let extension = file.client_extension().map(str::to_lowercase).unwrap_or_default();
                    let is_text = TEXT_EXTENSIONS.contains(&extension.as_str())
                        && std::str::from_utf8(&file.bytes().await?).is_ok();
                    if !is_text {
                        invalid!(attachments => "Attach images, PDFs, zip archives or plain-text logs.");
                    }

                    Upload {
                        mime: "text/plain",
                        extension,
                        file,
                    }
                }
            };
            uploads.push(upload);
        }

        Ok(uploads)
    }

    /// Stores each upload under the issue and records it, attached to the comment when there is one.
    pub async fn store_all(
        uploads: Vec<Upload>,
        issue: &Issue,
        comment_id: Option<i64>,
        user: &User,
    ) -> laravel::Result<()> {
        for upload in uploads {
            let path = upload.store(&format!("attachments/{}", issue.id)).await?;

            create!(Attachment {
                issue_id: issue.id,
                comment_id,
                user_id: Some(user.id),
                name: upload.name(),
                size: upload.size(),
                mime: upload.mime,
                path,
            })
            .await?;
        }

        Ok(())
    }

    pub fn is_by(&self, user: &User) -> bool {
        self.user_id == Some(user.id)
    }
}

impl Upload {
    /// Saves the file in the directory under a fresh name, returning its path.
    pub async fn store(&self, directory: &str) -> laravel::Result<String> {
        self.file
            .store_as(directory, format!("{}.{}", str::uuid(), self.extension))
            .await
    }

    /// The name to show for the file.
    pub fn name(&self) -> String {
        display_name(self.file.client_name())
    }

    pub fn size(&self) -> i64 {
        self.file.size() as i64
    }

    pub fn mime(&self) -> &'static str {
        self.mime
    }
}

/// Keeps the browser's file name readable without letting it carry a path.
fn display_name(client_name: &str) -> String {
    let name = client_name
        .rsplit(['/', '\\'])
        .next()
        .map(str::trim)
        .filter(|name| !name.is_empty())
        .unwrap_or("attachment");

    name.chars().take(200).collect()
}

pub struct AttachmentPolicy;

#[policy]
impl AttachmentPolicy {
    /// Uploaders may take back their files, and managers may remove anything from their project.
    pub async fn delete(user: &User, attachment: &Attachment) -> laravel::Result<bool> {
        if attachment.is_by(user) {
            return Ok(true);
        }

        let issue = Issue::find_or_fail(attachment.issue_id).await?;

        Ok(ProjectMember::role_in(issue.project_id, user.id).await? == Some(Role::Manager))
    }
}

#[factory(Attachment)]
pub struct AttachmentFactory;

impl AttachmentFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Attachment> {
        create!(Attachment {
            issue: Issue::factory(),
            name: format!("{}.png", fake.word()),
            path: format!("attachments/{}.png", str::uuid()),
            mime: "image/png",
            size: 1024_i64,
        })
    }
}
