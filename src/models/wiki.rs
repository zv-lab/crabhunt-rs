use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;
use serde::Serialize;

use crate::models::{Project, ProjectMember, Role, Upload, User};

/// The page a project's wiki opens on.
pub const HOME: &str = "home";

/// A page of a project's wiki, written in Markdown. Every save keeps a revision.
#[model]
pub struct WikiPage {
    pub id: i64,
    pub project_id: i64,
    /// The page's name in links and addresses, such as `release-checklist`; unique within the project.
    pub slug: String,
    pub title: String,
    pub body: String,
    /// Whoever saved the current version; empty once they are deleted.
    pub user_id: Option<i64>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub project: BelongsTo<Project>,
    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
    #[has_many]
    pub wiki_revisions: HasMany<WikiRevision>,
    #[has_many]
    pub wiki_files: HasMany<WikiFile>,
}

/// A saved version of a page.
#[model]
pub struct WikiRevision {
    pub id: i64,
    pub wiki_page_id: i64,
    /// Counts the page's revisions from 1.
    pub number: i32,
    pub user_id: Option<i64>,
    pub title: String,
    pub body: String,
    /// What the editor said they changed.
    pub summary: Option<String>,
    /// The revision this one brought back, when it is a restore.
    pub restored_from: Option<i32>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub wiki_page: BelongsTo<WikiPage>,
    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
}

/// A file attached to a page, which its text can show as `![caption](name.png)`.
#[model]
pub struct WikiFile {
    pub id: i64,
    pub wiki_page_id: i64,
    pub user_id: Option<i64>,
    pub name: String,
    pub path: String,
    pub mime: String,
    pub size: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub wiki_page: BelongsTo<WikiPage>,
}

/// A page as the wiki's page list and link resolver know it.
#[derive(Serialize)]
pub struct PageLink {
    pub slug: String,
    pub title: String,
}

/// A change to a page, kept as its next revision.
pub struct Edit<'a> {
    pub user: &'a User,
    pub summary: Option<String>,
    pub restored_from: Option<i32>,
}

impl WikiPage {
    /// Every page of the project, the home page first and the rest by title.
    pub async fn links(project_id: i64) -> laravel::Result<Vec<PageLink>> {
        let mut pages: Vec<PageLink> = WikiPage::query()
            .filter(WikiPage::project_id.eq(project_id))
            .order_by(WikiPage::title)
            .get()
            .await?
            .into_iter()
            .map(|page| PageLink {
                slug: page.slug,
                title: page.title,
            })
            .collect();
        pages.sort_by_key(|page| page.slug != HOME);

        Ok(pages)
    }

    pub async fn find_by_slug(project_id: i64, slug: &str) -> laravel::Result<Option<WikiPage>> {
        WikiPage::query()
            .filter(WikiPage::project_id.eq(project_id) & WikiPage::slug.eq(slug))
            .first()
            .await
    }

    /// Records the page as it is now as its next revision.
    pub async fn keep_revision(&self, edit: Edit<'_>) -> laravel::Result<WikiRevision> {
        let last = WikiRevision::query()
            .filter(WikiRevision::wiki_page_id.eq(self.id))
            .max(WikiRevision::number)
            .await?;

        create!(WikiRevision {
            wiki_page_id: self.id,
            number: last.unwrap_or(0) + 1,
            user_id: Some(edit.user.id),
            title: self.title.clone(),
            body: self.body.clone(),
            summary: edit.summary,
            restored_from: edit.restored_from,
        })
        .await
    }

    /// Where the page's files are stored; the directory goes when the page does.
    pub fn files_directory(&self) -> String {
        format!("wiki/{}", self.id)
    }
}

impl WikiFile {
    /// Stores each upload with the page and records it.
    pub async fn store_all(uploads: Vec<Upload>, page: &WikiPage, user: &User) -> laravel::Result<()> {
        for upload in uploads {
            let path = upload.store(&page.files_directory()).await?;

            create!(WikiFile {
                wiki_page_id: page.id,
                user_id: Some(user.id),
                name: upload.name(),
                size: upload.size(),
                mime: upload.mime(),
                path,
            })
            .await?;
        }

        Ok(())
    }
}

pub struct WikiPagePolicy;

#[policy]
impl WikiPagePolicy {
    /// Developers and managers write the wiki; everyone who can see the project can read it.
    pub async fn create(user: &User, project: &Project) -> laravel::Result<bool> {
        Ok(ProjectMember::role_in(project.id, user.id).await? >= Some(Role::Developer))
    }

    pub async fn update(user: &User, page: &WikiPage) -> laravel::Result<bool> {
        Ok(ProjectMember::role_in(page.project_id, user.id).await? >= Some(Role::Developer))
    }

    /// Managers delete pages and move them to other projects they manage.
    pub async fn delete(user: &User, page: &WikiPage) -> laravel::Result<bool> {
        Ok(ProjectMember::role_in(page.project_id, user.id).await? == Some(Role::Manager))
    }
}

#[factory(WikiPage)]
pub struct WikiPageFactory;

impl WikiPageFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<WikiPage> {
        create!(WikiPage {
            project: Project::factory(),
            slug: fake.unique().slug(),
            title: fake.sentence(),
            body: fake.paragraph(),
        })
    }
}
