use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::wiki_pages;
use crate::http::toast::Toast;
use crate::models::{Project, ProjectMember, Role, User, WikiPage, WikiPagePolicy};

#[laravel::input]
#[validate(authorize(WikiPagePolicy::delete, route("wiki_page")))]
pub struct MovePage {
    /// The key of the project the page goes to.
    #[validate(required, max_length(10))]
    project: String,
}

/// Moves a page, with its history and files, to another project the manager also manages.
pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    mut wiki_page: WikiPage,
    Valid(form): Valid<MovePage>,
) -> laravel::Result<Redirect> {
    let destination = Project::query()
        .filter(Project::key.eq(form.project.to_uppercase()))
        .first()
        .await?;
    let Some(destination) = destination.filter(|destination| destination.id != project.id) else {
        invalid!(project => "Choose another project you manage.");
    };
    if ProjectMember::role_in(destination.id, user.id).await? != Some(Role::Manager) {
        invalid!(project => "Choose another project you manage.");
    }
    if WikiPage::find_by_slug(destination.id, &wiki_page.slug).await?.is_some() {
        invalid!(project => "That project already has a page with this name.");
    }

    update!(wiki_page {
        project_id: destination.id
    })
    .await?;
    Toast::success("Page moved")
        .description(":title now lives in :project.")
        .with("title", &wiki_page.title)
        .with("project", &destination.name)
        .flash()?;

    Ok(redirect!(wiki_pages::show, &destination, &wiki_page))
}
