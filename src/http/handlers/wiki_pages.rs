use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::storage;
use laravel::validation::invalid;
use serde_json::json;

use crate::http::resources::AttachmentFile;
use crate::http::toast::Toast;
use crate::models::{
    Attachment, Edit, HOME, Project, ProjectMember, ProjectPolicy, Role, User, WikiFile, WikiPage, WikiPagePolicy,
    WikiRevision,
};

#[laravel::query]
pub struct NewPage {
    /// The name a missing page's link asked for.
    #[default]
    #[validate(max_length(100))]
    slug: String,
}

#[laravel::input]
#[validate(authorize(WikiPagePolicy::create, route("project")))]
pub struct StorePage {
    // Lowercase words joined by hyphens, such as `release-checklist`, and none of the wiki's own addresses.
    #[transform(lowercase)]
    #[validate(
        required,
        max_length(100),
        regex(r"\A[a-z0-9]+(?:-[a-z0-9]+)*\z").message("Use lowercase letters, numbers and hyphens, such as release-checklist."),
        not_regex(r"\A(?:create|search)\z").message("This name is used by the wiki itself. Choose another."),
        label = "name"
    )]
    slug: String,
    #[validate(required, max_length(255))]
    title: String,
    #[validate(required, max_length(100000))]
    body: String,
    #[serde(default)]
    #[validate(max_items(10), max_kilobytes(10240))]
    attachments: Vec<UploadedFile>,
}

#[laravel::input]
#[validate(authorize(WikiPagePolicy::update, route("wiki_page")))]
pub struct UpdatePage {
    #[validate(required, max_length(255))]
    title: String,
    #[validate(required, max_length(100000))]
    body: String,
    /// What changed, kept with the revision.
    #[validate(max_length(255))]
    summary: Option<String>,
    #[serde(default)]
    #[validate(max_items(10), max_kilobytes(10240))]
    attachments: Vec<UploadedFile>,
}

/// The wiki's home page, or a way to start it when there is none yet.
pub async fn index(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let home = WikiPage::find_by_slug(project.id, HOME).await?;
    render(&user, project, home).await
}

pub async fn create(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Query(new): Query<NewPage>,
) -> laravel::Result<Page> {
    user.authorize(WikiPagePolicy::create, &project).await?;

    let slug = new.slug.trim().to_lowercase();
    // The home page is called Home; any other name becomes a title, `release-checklist` as `Release checklist`.
    let title = if slug == HOME {
        "Home".to_string()
    } else {
        let mut words = slug.replace('-', " ");
        if let Some(first) = words.get_mut(..1) {
            first.make_ascii_uppercase();
        }
        words
    };

    Ok(inertia::render(
        "Wiki/Create",
        props! {
            manages => user.can(ProjectPolicy::update, &project).await?,
            pages => WikiPage::links(project.id).await?,
            people => ProjectMember::people(project.id).await?,
            draft => json!({ "slug": slug, "title": title }),
            project,
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Valid(form): Valid<StorePage>,
) -> laravel::Result<Redirect> {
    if WikiPage::find_by_slug(project.id, &form.slug).await?.is_some() {
        invalid!(slug => "Another page in this project already has this name.");
    }
    let uploads = Attachment::check(form.attachments.clone()).await?;

    let page = create!(WikiPage {
        project_id: project.id,
        slug: form.slug.clone(),
        title: form.title.clone(),
        body: form.body.clone(),
        user_id: Some(user.id),
    })
    .await?;
    page.keep_revision(Edit {
        user: &user,
        summary: None,
        restored_from: None,
    })
    .await?;
    WikiFile::store_all(uploads, &page, &user).await?;
    Toast::success("Page created")
        .description(":title is in the wiki.")
        .with("title", &page.title)
        .flash()?;

    Ok(redirect!(show, &project, &page))
}

pub async fn show(
    Authenticated(user): Authenticated<User>,
    project: Project,
    wiki_page: WikiPage,
) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    render(&user, project, Some(wiki_page)).await
}

pub async fn edit(
    Authenticated(user): Authenticated<User>,
    project: Project,
    wiki_page: WikiPage,
) -> laravel::Result<Page> {
    user.authorize(WikiPagePolicy::update, &wiki_page).await?;

    Ok(inertia::render(
        "Wiki/Edit",
        props! {
            manages => user.can(ProjectPolicy::update, &project).await?,
            pages => WikiPage::links(project.id).await?,
            people => ProjectMember::people(project.id).await?,
            files => AttachmentFile::for_wiki_page(&project, &wiki_page, true).await?,
            page => json!({ "slug": wiki_page.slug, "title": wiki_page.title, "body": wiki_page.body }),
            project,
        },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    project: Project,
    mut wiki_page: WikiPage,
    Valid(form): Valid<UpdatePage>,
) -> laravel::Result<Redirect> {
    let uploads = Attachment::check(form.attachments.clone()).await?;

    if wiki_page.title != form.title || wiki_page.body != form.body {
        update!(wiki_page {
            title: form.title.clone(),
            body: form.body.clone(),
            user_id: Some(user.id),
        })
        .await?;
        wiki_page
            .keep_revision(Edit {
                user: &user,
                summary: form.summary.clone().filter(|summary| !summary.trim().is_empty()),
                restored_from: None,
            })
            .await?;
    }
    WikiFile::store_all(uploads, &wiki_page, &user).await?;
    Toast::success("Page saved")
        .description(":title is up to date.")
        .with("title", &wiki_page.title)
        .flash()?;

    Ok(redirect!(show, &project, &wiki_page))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    wiki_page: WikiPage,
) -> laravel::Result<Redirect> {
    user.authorize(WikiPagePolicy::delete, &wiki_page).await?;

    let files = wiki_page.files_directory();
    let title = wiki_page.title.clone();
    wiki_page.delete().await?;
    storage::delete_directory(&files).await?;
    Toast::info("Page deleted")
        .description(":title, its history and its files were removed.")
        .with("title", title)
        .flash()?;

    Ok(redirect!(index, &project))
}

/// A page with the wiki around it: every page to move between, and what the viewer may do here.
async fn render(user: &User, project: Project, page: Option<WikiPage>) -> laravel::Result<Page> {
    let can_create = user.can(WikiPagePolicy::create, &project).await?;
    let (can_update, can_delete) = match &page {
        Some(page) => (
            user.can(WikiPagePolicy::update, page).await?,
            user.can(WikiPagePolicy::delete, page).await?,
        ),
        None => (false, false),
    };

    let detail = match &page {
        Some(page) => {
            let editor = match page.user_id {
                Some(id) => User::query().filter(User::id.eq(id)).value(User::name).await?,
                None => None,
            };
            let revisions = WikiRevision::query()
                .filter(WikiRevision::wiki_page_id.eq(page.id))
                .count()
                .await?;

            Some(json!({
                "slug": page.slug,
                "title": page.title,
                "body": page.body,
                "editor": editor,
                "revisions": revisions,
                "created_at": page.created_at,
                "updated_at": page.updated_at,
            }))
        }
        None => None,
    };
    let files = match &page {
        Some(page) => AttachmentFile::for_wiki_page(&project, page, false).await?,
        None => Vec::new(),
    };
    // Other projects the viewer manages, where a manager may move the page.
    let destinations = if can_delete {
        move_destinations(user, &project).await?
    } else {
        Vec::new()
    };

    Ok(inertia::render(
        "Wiki/Show",
        props! {
            manages => user.can(ProjectPolicy::update, &project).await?,
            pages => WikiPage::links(project.id).await?,
            people => ProjectMember::people(project.id).await?,
            page => detail,
            can => json!({ "create": can_create, "update": can_update, "delete": can_delete }),
            files,
            destinations,
            project,
        },
    ))
}

async fn move_destinations(user: &User, project: &Project) -> laravel::Result<Vec<serde_json::Value>> {
    let managed = ProjectMember::query()
        .filter(ProjectMember::user_id.eq(user.id) & ProjectMember::role.eq(Role::Manager))
        .filter(ProjectMember::project_id.ne(project.id))
        .pluck(ProjectMember::project_id)
        .await?;

    Ok(Project::query()
        .filter(Project::id.is_in(managed))
        .order_by(Project::name)
        .get()
        .await?
        .into_iter()
        .map(|project| json!({ "key": project.key, "name": project.name }))
        .collect())
}
