use laravel::auth::{Access, policy};
use laravel::crypt::Encrypted;
use laravel::model::{Faker, HasMany, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Issue, ProjectMember, Role, User, WikiPage};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Visibility {
    /// Every signed-in user may see the project.
    Public,
    /// Only the project's members may see it.
    #[default]
    Private,
}

#[model(route_key = "key")]
pub struct Project {
    pub id: i64,
    /// A short uppercase code, such as `CRAB`, that prefixes the project's issue numbers.
    pub key: String,
    pub name: String,
    pub description: Option<String>,
    /// Where the project's code lives, such as a GitHub or GitLab repository.
    pub repository_url: Option<String>,
    /// Signs the push webhooks from the repository, so nobody else can post commits to the project.
    #[serde(skip)]
    pub webhook_secret: Option<Encrypted<String>>,
    /// When the repository last sent a push webhook.
    pub last_push_at: Option<Timestamp>,
    #[default]
    pub visibility: Visibility,
    #[default]
    pub last_issue_number: i32,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[has_many]
    pub members: HasMany<ProjectMember>,
    #[has_many]
    pub issues: HasMany<Issue>,
    #[has_many]
    pub wiki_pages: HasMany<WikiPage>,
}

impl Project {
    pub async fn role_of(&self, user: &User) -> laravel::Result<Option<Role>> {
        ProjectMember::role_in(self.id, user.id).await
    }
}

pub struct ProjectPolicy;

#[policy]
impl ProjectPolicy {
    pub fn create(_user: &User) -> bool {
        true
    }

    pub async fn view(user: &User, project: &Project) -> laravel::Result<Access> {
        if project.visibility == Visibility::Public || project.role_of(user).await?.is_some() {
            return Ok(Access::allow());
        }

        Ok(Access::deny_as_not_found())
    }

    pub async fn update(user: &User, project: &Project) -> laravel::Result<bool> {
        Self::manages(user, project).await
    }

    pub async fn delete(user: &User, project: &Project) -> laravel::Result<bool> {
        Self::manages(user, project).await
    }

    pub async fn manage_members(user: &User, project: &Project) -> laravel::Result<bool> {
        Self::manages(user, project).await
    }
}

impl ProjectPolicy {
    async fn manages(user: &User, project: &Project) -> laravel::Result<bool> {
        Ok(project.role_of(user).await? == Some(Role::Manager))
    }
}

#[factory(Project)]
pub struct ProjectFactory;

impl ProjectFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Project> {
        create!(Project {
            key: fake.unique().alphanumeric(6).to_uppercase(),
            name: fake.company(),
        })
    }

    pub fn public(self) -> Self {
        self.state(|project, _| project.visibility(Visibility::Public))
    }
}
