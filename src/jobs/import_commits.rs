use std::net::{IpAddr, SocketAddr};
use std::sync::Arc;

use laravel::http::client;
use laravel::http::client::reqwest::dns::{Addrs, Name, Resolve, Resolving};
use laravel::http::client::reqwest::{Url, redirect};
use laravel::model::update;
use laravel::queue::{Queueable, job};
use laravel::time::Timestamp;
use serde_json::Value;

use crate::models::{Change, Host, IncomingCommit, Project, Repository};
use crate::plugins::source_control::{self, closing_words};

/// How many commits one page of a host's API holds.
const PER_PAGE: usize = 100;

/// How many pages of each branch a full import reads, so a huge history can't run forever.
const MOST_PAGES: u32 = 50;

/// Reads a repository's history from its host's API and keeps the commits it hasn't seen,
/// linked to the issues they mention. Old commits link to issues but never move them.
#[derive(Queueable)]
pub struct ImportCommits {
    pub repository: Repository,
    /// Every page of history, rather than the newest page of each branch.
    #[serde(default)]
    pub everything: bool,
}

#[job]
impl ImportCommits {
    async fn handle(self) -> laravel::Result<()> {
        let mut repository = self.repository;
        let Some(settings) = source_control::settings().await? else {
            return Ok(());
        };

        match import(&repository, self.everything, &closing_words(&settings)).await? {
            Ok(_) => {
                update!(repository {
                    imported_at: Some(laravel::now().timestamp()),
                    import_error: None::<String>
                })
                .await?
            }
            Err(error) => {
                update!(repository {
                    import_error: Some(error)
                })
                .await?
            }
        }

        Ok(())
    }
}

/// Imports the tracked branches and returns how many commits were new, or why the host said no.
async fn import(
    repository: &Repository,
    everything: bool,
    closing_words: &[String],
) -> laravel::Result<Result<usize, String>> {
    let Some(api) = repository.api_url() else {
        return Ok(Err("The repository URL isn't one the host's API can read.".into()));
    };
    if !reachable(&api) {
        return Ok(Err("Imports only read hosts at a public address, over https.".into()));
    }
    let project = Project::find_or_fail(repository.project_id).await?;
    let branches = match branches(repository, &api).await? {
        Ok(branches) => branches,
        Err(error) => return Ok(Err(error)),
    };

    let mut kept = 0;
    for branch in &branches {
        for page in 1..=if everything { MOST_PAGES } else { 1 } {
            let commits = match fetch(repository, &commits_url(repository, &api), branch, page).await? {
                Ok(commits) => commits,
                Err(error) => return Ok(Err(error)),
            };
            let full = commits.len() >= PER_PAGE;

            for commit in commits.iter().filter_map(|commit| incoming(repository.host, commit)) {
                if repository
                    .keep(&project, Some(branch), commit, closing_words)
                    .await?
                    .is_some()
                {
                    kept += 1;
                }
            }
            if !full {
                break;
            }
        }
    }

    Ok(Ok(kept))
}

/// The branches to read: the ones named, or the host's branches that match a pattern like `*`.
async fn branches(repository: &Repository, api: &str) -> laravel::Result<Result<Vec<String>, String>> {
    let patterns: Vec<&str> = repository.branch_patterns().collect();
    if !patterns.iter().any(|pattern| pattern.ends_with('*')) {
        return Ok(Ok(patterns.into_iter().map(String::from).collect()));
    }

    let url = match repository.host {
        Host::Gitlab => format!("{api}/repository/branches"),
        Host::Github | Host::Gitea | Host::Forgejo => format!("{api}/branches"),
    };
    let found = match get(repository, &url, &[("per_page", "100".into()), ("limit", "100".into())]).await? {
        Ok(found) => found,
        Err(error) => return Ok(Err(error)),
    };

    Ok(Ok(found
        .iter()
        .filter_map(|branch| branch["name"].as_str())
        .filter(|name| repository.tracks(name))
        .map(String::from)
        .collect()))
}

fn commits_url(repository: &Repository, api: &str) -> String {
    match repository.host {
        Host::Gitlab => format!("{api}/repository/commits"),
        Host::Github | Host::Gitea | Host::Forgejo => format!("{api}/commits"),
    }
}

/// One page of a branch's commits, newest first.
async fn fetch(
    repository: &Repository,
    url: &str,
    branch: &str,
    page: u32,
) -> laravel::Result<Result<Vec<Value>, String>> {
    let branch_key = match repository.host {
        Host::Gitlab => "ref_name",
        Host::Github | Host::Gitea | Host::Forgejo => "sha",
    };

    get(
        repository,
        url,
        &[
            (branch_key, branch.to_string()),
            ("page", page.to_string()),
            ("per_page", PER_PAGE.to_string()),
            ("limit", PER_PAGE.to_string()),
        ],
    )
    .await
}

/// A list from the host's API, with the repository's token when it has one.
async fn get(
    repository: &Repository,
    url: &str,
    query: &[(&str, String)],
) -> laravel::Result<Result<Vec<Value>, String>> {
    let mut request = client::get(url)
        .accept_json()
        .header("user-agent", "CrabHunt")
        .query(
            query
                .iter()
                .map(|(key, value)| (*key, value.as_str()))
                .collect::<Vec<_>>(),
        )
        .configure_transport(|transport| {
            transport
                .redirect(redirect::Policy::none())
                .no_proxy()
                .dns_resolver(Arc::new(PublicAddresses))
        });
    if let Some(token) = repository.access_token.as_deref() {
        request = request.token(token);
    }

    let Ok(response) = request.await else {
        return Ok(Err("The host couldn't be reached.".into()));
    };
    if response.status() == 401 || response.status() == 403 || response.status() == 404 {
        return Ok(Err(
            "The host turned the request away. A private repository needs an access token that may read it.".into(),
        ));
    }
    if response.redirect() || response.failed() {
        return Ok(Err(format!(
            "The host answered with an error ({}).",
            response.status().as_u16()
        )));
    }

    Ok(response
        .json::<Vec<Value>>()
        .map_err(|_| "The host's answer wasn't a list of commits.".to_string()))
}

/// Whether an API URL is https and doesn't name an address on the server's own network. A
/// manager types the repository URL, so an import must not become a way to reach loopback,
/// private ranges or a cloud's metadata service. Names are checked as they resolve, by
/// [`PublicAddresses`]; an address written into the URL never resolves, so it's checked here.
fn reachable(api: &str) -> bool {
    let Ok(url) = Url::parse(api) else {
        return false;
    };
    if url.scheme() != "https" {
        return false;
    }

    let Some(host) = url.host_str() else {
        return false;
    };
    match host.trim_start_matches('[').trim_end_matches(']').parse() {
        Ok(ip) => public(ip),
        Err(_) => !host.eq_ignore_ascii_case("localhost"),
    }
}

/// Resolves a host's name to its public addresses only, so the connection goes to an address
/// that was checked rather than to whatever the name points at by the time it connects.
struct PublicAddresses;

impl Resolve for PublicAddresses {
    fn resolve(&self, name: Name) -> Resolving {
        let host = name.as_str().to_owned();

        Box::pin(async move {
            let addresses: Vec<SocketAddr> = tokio::net::lookup_host((host.as_str(), 0))
                .await?
                .filter(|address| public(address.ip()))
                .collect();
            if addresses.is_empty() {
                return Err(format!("{host} has no public address").into());
            }

            Ok(Box::new(addresses.into_iter()) as Addrs)
        })
    }
}

fn public(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(ip) => {
            let [a, b, ..] = ip.octets();
            !(ip.is_unspecified()
                || ip.is_loopback()
                || ip.is_private()
                || ip.is_link_local()
                || ip.is_broadcast()
                || ip.is_documentation()
                || ip.is_multicast()
                || a == 0
                || a >= 240
                || (a == 100 && (64..128).contains(&b))
                || (a == 198 && (b == 18 || b == 19)))
        }
        IpAddr::V6(ip) => match ip.to_ipv4_mapped() {
            Some(mapped) => public(IpAddr::V4(mapped)),
            None => {
                let first = ip.segments()[0];
                !(ip.is_unspecified()
                    || ip.is_loopback()
                    || ip.is_multicast()
                    || (first & 0xfe00) == 0xfc00
                    || (first & 0xffc0) == 0xfe80
                    || first == 0x2001 && ip.segments()[1] == 0x0db8)
            }
        },
    }
}

/// A commit from the host's API, in the shape each host gives it.
fn incoming(host: Host, commit: &Value) -> Option<IncomingCommit> {
    let text = |value: &Value| value.as_str().map(String::from);

    match host {
        Host::Gitlab => Some(IncomingCommit {
            sha: text(&commit["id"])?,
            message: text(&commit["message"]).unwrap_or_default(),
            author_name: text(&commit["author_name"]).unwrap_or_default(),
            author_email: text(&commit["author_email"]),
            url: text(&commit["web_url"]),
            committed_at: moment(&commit["authored_date"]),
            files: Vec::new(),
        }),
        Host::Github | Host::Gitea | Host::Forgejo => {
            let details = &commit["commit"];
            Some(IncomingCommit {
                sha: text(&commit["sha"])?,
                message: text(&details["message"]).unwrap_or_default(),
                author_name: text(&details["author"]["name"]).unwrap_or_default(),
                author_email: text(&details["author"]["email"]),
                url: text(&commit["html_url"]),
                committed_at: moment(&details["author"]["date"]),
                // Gitea and Forgejo list the files; GitHub only does on each commit's own page.
                files: commit["files"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(|file| {
                        let change = match file["status"].as_str()? {
                            "added" => Change::Added,
                            "removed" | "deleted" => Change::Removed,
                            _ => Change::Modified,
                        };
                        Some((text(&file["filename"])?, change))
                    })
                    .collect(),
            })
        }
    }
}

fn moment(value: &Value) -> Option<Timestamp> {
    value.as_str()?.parse().ok()
}
