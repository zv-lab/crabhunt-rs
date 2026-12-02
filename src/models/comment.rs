use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Issue, ProjectMember, Role, User};

#[model]
pub struct Comment {
    pub id: i64,
    pub issue_id: i64,
    /// Empty once the author is deleted; what they said stays in the discussion.
    pub user_id: Option<i64>,
    pub body: String,
    /// The key of the plugin that posted the comment, which then has no user.
    pub plugin: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub issue: BelongsTo<Issue>,
    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
}

impl Comment {
    pub fn is_by(&self, user: &User) -> bool {
        self.user_id == Some(user.id)
    }

    pub fn edited(&self) -> bool {
        self.updated_at != self.created_at
    }
}

pub struct CommentPolicy;

#[policy]
impl CommentPolicy {
    pub async fn create(user: &User, issue: &Issue) -> laravel::Result<bool> {
        Ok(ProjectMember::role_in(issue.project_id, user.id).await? >= Some(Role::Reporter))
    }

    pub fn update(user: &User, comment: &Comment) -> bool {
        comment.is_by(user)
    }

    /// Authors may take back what they wrote, and managers may remove anything from their project.
    pub async fn delete(user: &User, comment: &Comment) -> laravel::Result<bool> {
        if comment.is_by(user) {
            return Ok(true);
        }

        let issue = Issue::find_or_fail(comment.issue_id).await?;

        Ok(ProjectMember::role_in(issue.project_id, user.id).await? == Some(Role::Manager))
    }
}

#[factory(Comment)]
pub struct CommentFactory;

impl CommentFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Comment> {
        create!(Comment {
            issue: Issue::factory(),
            body: fake.paragraph(),
        })
    }
}
