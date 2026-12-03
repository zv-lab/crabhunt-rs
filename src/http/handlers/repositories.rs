use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;
use serde_json::{Value, json};

use crate::http::handlers::pushes;
use crate::http::toast::Toast;
use crate::models::{Commit, Host, IssueCommit, Project, ProjectPolicy, Repository, RepositoryPolicy, User};
use crate::plugins::source_control::ensure_on;

#[laravel::input]
#[validate(authenticated)]
pub struct RepositoryForm {
    #[validate(required, max_length(80))]
    name: String,
    host: Host,
    #[validate(required, url, max_length(255))]
    url: String,
    #[validate(required, max_length(255))]
    branches: String,
    /// A new token; left empty, the repository keeps the one it has.
    #[validate(max_length(255))]
    access_token: Option<String>,
    #[serde(default)]
    forget_token: bool,
}

impl RepositoryForm {
    fn token(&self) -> Option<&str> {
        self.access_token
            .as_deref()
            .map(str::trim)
            .filter(|token| !token.is_empty())
    }
}

#[laravel::query]
#[derive(Serialize)]
pub struct CommitFilters {
    #[default]
    #[validate(max_length(100))]
    #[serde(skip_serializing_if = "String::is_empty")]
    q: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    branch: Option<String>,
}

/// Enough to scan a day or two of work; search narrows the rest down.
const COMMITS_PER_PAGE: u64 = 30;

/// A project's repositories and its newest commits across them.
pub async fn index(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    ensure_on().await?;
    user.authorize(ProjectPolicy::view, &project).await?;

    let repositories = Repository::query()
        .filter(Repository::project_id.eq(project.id))
        .order_by(Repository::name.asc())
        .get()
        .await?;
    let mut listed = Vec::new();
    for repository in &repositories {
        let commits = Commit::query()
            .filter(Commit::repository_id.eq(repository.id))
            .count()
            .await?;
        listed.push(json!({ "repository": repository, "commits": commits }));
    }

    let commits = Commit::query()
        .filter(Commit::repository_id.is_in(repositories.iter().map(|repository| repository.id).collect::<Vec<_>>()))
        .with((Commit::user, Commit::issue_links.with(IssueCommit::issue)))
        .order_by(Commit::committed_at.desc())
        .limit(15)
        .get()
        .await?
        .iter()
        .map(|commit| row(&project, commit))
        .collect::<Vec<_>>();

    Ok(inertia::render(
        "Repositories/Index",
        props! {
            repositories => listed,
            commits,
            manages => user.can(ProjectPolicy::update, &project).await?,
            project,
        },
    ))
}

pub async fn create(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    ensure_on().await?;
    user.authorize(ProjectPolicy::update, &project).await?;

    Ok(inertia::render("Repositories/Create", props! { project }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Valid(form): Valid<RepositoryForm>,
) -> laravel::Result<Redirect> {
    ensure_on().await?;
    user.authorize(ProjectPolicy::update, &project).await?;
    unique_name(&project, &form.name, None).await?;

    let repository = create!(Repository {
        project_id: project.id,
        name: form.name.trim(),
        host: form.host,
        url: form.url.trim(),
        branches: form.branches.trim(),
        webhook_secret: Some(laravel::str::random(40)),
        access_token: form.token(),
    })
    .await?;

    Toast::success("Repository added")
        .description("Add the webhook below to the repository, so new commits arrive as they are pushed.")
        .flash()?;

    Ok(redirect!(edit, &project, &repository))
}

/// A repository's commits, newest first, narrowed by a search and a branch.
pub async fn show(
    Authenticated(user): Authenticated<User>,
    project: Project,
    repository: Repository,
    Query(filters): Query<CommitFilters>,
) -> laravel::Result<Page> {
    ensure_on().await?;
    user.authorize(ProjectPolicy::view, &project).await?;

    let search = filters.q.trim();
    let branches = Commit::query()
        .filter(Commit::repository_id.eq(repository.id) & Commit::branch.is_not_null())
        .distinct()
        .pluck(Commit::branch)
        .await?;
    let total = Commit::query()
        .filter(Commit::repository_id.eq(repository.id))
        .count()
        .await?;

    let commits = Commit::query()
        .filter(Commit::repository_id.eq(repository.id))
        .filter(filters.branch.as_ref().map(|branch| Commit::branch.eq(branch)))
        .filter((!search.is_empty()).then(|| {
            db::any([
                Commit::message.contains(search),
                Commit::sha.starts_with(search.to_lowercase()),
                Commit::author_name.contains(search),
            ])
        }))
        .with((Commit::user, Commit::issue_links.with(IssueCommit::issue)))
        .order_by(Commit::committed_at.desc())
        .paginate(COMMITS_PER_PAGE)
        .await?
        .map(|commit| row(&project, &commit))
        .appends(&filters)
        .on_each_side(1);

    Ok(inertia::render(
        "Repositories/Show",
        props! {
            branches => branches.into_iter().flatten().collect::<Vec<String>>(),
            manages => user.can(RepositoryPolicy::update, &repository).await?,
            repository,
            commits,
            total,
            filters,
            project,
        },
    ))
}

pub async fn edit(
    Authenticated(user): Authenticated<User>,
    project: Project,
    repository: Repository,
) -> laravel::Result<Page> {
    ensure_on().await?;
    user.authorize(RepositoryPolicy::update, &repository).await?;

    let webhook = json!({
        "url": route!(pushes::store, &repository)?,
        "secret": repository.webhook_secret.as_deref(),
    });

    Ok(inertia::render(
        "Repositories/Edit",
        props! {
            has_token => repository.access_token.is_some(),
            webhook,
            repository,
            project,
        },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    project: Project,
    mut repository: Repository,
    Valid(form): Valid<RepositoryForm>,
) -> laravel::Result<Redirect> {
    ensure_on().await?;
    user.authorize(RepositoryPolicy::update, &repository).await?;
    unique_name(&project, &form.name, Some(repository.id)).await?;

    let token = match form.token() {
        Some(token) => Some(token.to_string()),
        None if form.forget_token => None,
        None => repository.access_token.as_deref().map(String::from),
    };
    update!(repository {
        name: form.name.trim(),
        host: form.host,
        url: form.url.trim(),
        branches: form.branches.trim(),
        access_token: token
    })
    .await?;

    Toast::success("Repository saved").flash()?;

    Ok(Redirect::back())
}

/// Removes the repository with its commits; issues lose the links to them.
pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    repository: Repository,
) -> laravel::Result<Redirect> {
    ensure_on().await?;
    user.authorize(RepositoryPolicy::delete, &repository).await?;

    repository.delete().await?;
    Toast::success("Repository removed").flash()?;

    Ok(redirect!(index, &project))
}

async fn unique_name(project: &Project, name: &str, except: Option<i64>) -> laravel::Result<()> {
    let taken = Repository::query()
        .filter(Repository::project_id.eq(project.id) & Repository::name.eq(name.trim()))
        .filter(except.map(|id| Repository::id.ne(id)))
        .exists()
        .await?;
    if taken {
        laravel::validation::invalid!(name => "The project has a repository with this name already.");
    }

    Ok(())
}

/// A commit in a list, with the issues it is linked to. Expects its author and links loaded.
pub(crate) fn row(project: &Project, commit: &Commit) -> Value {
    let author: &Option<User> = &commit.user;

    json!({
        "id": commit.id,
        "sha": commit.sha,
        "short_sha": commit.short_sha(),
        "summary": commit.summary(),
        "author": author.as_ref().map_or(commit.author_name.as_str(), |user| user.name.as_str()),
        "branch": commit.branch,
        "committed_at": commit.committed_at,
        "url": commit.url,
        "href": format!("/projects/{}/repositories/{}/commits/{}", project.key, commit.repository_id, commit.sha),
        "issues": commit
            .issue_links
            .iter()
            .map(|link| json!({ "number": link.issue.number, "closes": link.closes }))
            .collect::<Vec<_>>(),
    })
}
