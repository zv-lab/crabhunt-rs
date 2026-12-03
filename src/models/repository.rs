use laravel::auth::policy;
use laravel::crypt::Encrypted;
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Commit, Project, ProjectPolicy, User};

/// Where a repository lives, which decides how its webhooks are signed and its API is read.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Host {
    #[default]
    Github,
    Gitlab,
    Gitea,
    Forgejo,
}

/// A source repository of a project, whose commits are kept and linked to the issues they mention.
#[model]
pub struct Repository {
    pub id: i64,
    pub project_id: i64,
    pub name: String,
    pub host: Host,
    /// The repository's page on its host, such as `https://github.com/owner/name`.
    pub url: String,
    /// Comma-separated branches whose commits are kept; `*` keeps every branch.
    #[default]
    pub branches: String,
    /// Signs the push webhooks the host sends, so nobody else can post commits here.
    #[serde(skip)]
    pub webhook_secret: Option<Encrypted<String>>,
    /// Reads a private repository's history from the host's API.
    #[serde(skip)]
    pub access_token: Option<Encrypted<String>>,
    pub last_push_at: Option<Timestamp>,
    pub imported_at: Option<Timestamp>,
    /// Why the last import stopped, until one succeeds.
    pub import_error: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub project: BelongsTo<Project>,
    #[has_many]
    pub commits: HasMany<Commit>,
}

impl Repository {
    /// The branch patterns, such as `main` or `release/*`.
    pub fn branch_patterns(&self) -> impl Iterator<Item = &str> {
        self.branches
            .split(',')
            .map(str::trim)
            .filter(|pattern| !pattern.is_empty())
    }

    /// Whether commits pushed to `branch` are kept.
    pub fn tracks(&self, branch: &str) -> bool {
        self.branch_patterns().any(|pattern| match pattern.strip_suffix('*') {
            Some(prefix) => branch.starts_with(prefix),
            None => pattern == branch,
        })
    }

    /// The repository's page without a trailing slash or `.git`.
    fn web_url(&self) -> &str {
        let url = self.url.trim().trim_end_matches('/');
        url.strip_suffix(".git").unwrap_or(url)
    }

    /// The commit's page on the host.
    pub fn commit_url(&self, sha: &str) -> String {
        match self.host {
            Host::Gitlab => format!("{}/-/commit/{sha}", self.web_url()),
            Host::Github | Host::Gitea | Host::Forgejo => format!("{}/commit/{sha}", self.web_url()),
        }
    }

    /// Where the host's API serves this repository, or nothing for a URL it can't be read from.
    pub fn api_url(&self) -> Option<String> {
        let url = self.web_url();
        let (scheme, rest) = url.split_once("://")?;
        let (domain, path) = rest.split_once('/')?;
        if path.is_empty() {
            return None;
        }

        Some(match self.host {
            Host::Github if domain.eq_ignore_ascii_case("github.com") => {
                format!("https://api.github.com/repos/{path}")
            }
            Host::Github => format!("{scheme}://{domain}/api/v3/repos/{path}"),
            Host::Gitlab => format!("{scheme}://{domain}/api/v4/projects/{}", path.replace('/', "%2F")),
            Host::Gitea | Host::Forgejo => format!("{scheme}://{domain}/api/v1/repos/{path}"),
        })
    }
}

/// Anyone who sees a project browses its repositories; its managers connect and change them.
pub struct RepositoryPolicy;

#[policy]
impl RepositoryPolicy {
    pub async fn update(user: &User, repository: &Repository) -> laravel::Result<bool> {
        let project = Project::find_or_fail(repository.project_id).await?;

        ProjectPolicy::update(user, &project).await
    }

    pub async fn delete(user: &User, repository: &Repository) -> laravel::Result<bool> {
        Self::update(user, repository).await
    }
}

#[factory(Repository)]
pub struct RepositoryFactory;

impl RepositoryFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Repository> {
        let name = format!("repo-{}", fake.unique().number(1..1_000_000));

        create!(Repository {
            project: Project::factory(),
            url: format!("https://github.com/crabhunt/{name}"),
            name,
            host: Host::Github,
            branches: "main",
        })
    }
}
