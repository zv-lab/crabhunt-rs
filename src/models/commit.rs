use laravel::model::{BelongsTo, HasMany, create, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Issue, Project, Repository, User};

/// A commit on one of the branches a repository keeps.
#[model]
pub struct Commit {
    pub id: i64,
    pub repository_id: i64,
    /// The account whose email the commit was written with, when there is one.
    pub user_id: Option<i64>,
    pub sha: String,
    pub message: String,
    pub author_name: String,
    pub author_email: Option<String>,
    /// The commit's page on the source host.
    pub url: Option<String>,
    /// The branch it was first seen on.
    pub branch: Option<String>,
    pub committed_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub repository: BelongsTo<Repository>,
    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
    #[has_many]
    pub files: HasMany<CommitFile>,
    #[has_many]
    pub issue_links: HasMany<IssueCommit>,
}

impl Commit {
    /// The first seven characters of the hash, as source hosts show it.
    pub fn short_sha(&self) -> &str {
        self.sha.get(..7).unwrap_or(&self.sha)
    }

    /// The first line of the message.
    pub fn summary(&self) -> &str {
        self.message.lines().next().unwrap_or_default()
    }
}

/// How a commit touched a file.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Change {
    Added,
    #[default]
    Modified,
    Removed,
}

/// A file a commit changed.
#[model]
pub struct CommitFile {
    pub id: i64,
    pub commit_id: i64,
    pub path: String,
    pub change: Change,
}

/// A commit linked to an issue, by its message or by hand.
#[model]
pub struct IssueCommit {
    pub id: i64,
    pub issue_id: i64,
    pub commit_id: i64,
    /// Whether the message said the commit fixes the issue.
    pub closes: bool,
    /// Who linked it by hand; empty when the message mentions the issue.
    pub user_id: Option<i64>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub issue: BelongsTo<Issue>,
    #[belongs_to]
    pub commit: BelongsTo<Commit>,
    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
}

/// A commit as a host reports it, before it is kept.
pub struct IncomingCommit {
    pub sha: String,
    pub message: String,
    pub author_name: String,
    pub author_email: Option<String>,
    pub url: Option<String>,
    pub committed_at: Option<Timestamp>,
    pub files: Vec<(String, Change)>,
}

impl Repository {
    /// Keeps a commit seen on `branch` with its files, linked to the project's issues its message
    /// mentions. Returns nothing for a commit kept before, such as one merged into another branch,
    /// and otherwise each linked issue with whether the message says the commit fixes it.
    pub async fn keep(
        &self,
        project: &Project,
        branch: Option<&str>,
        incoming: IncomingCommit,
        closing_words: &[String],
    ) -> laravel::Result<Option<Vec<(Issue, bool)>>> {
        if Commit::query()
            .filter(Commit::repository_id.eq(self.id) & Commit::sha.eq(&incoming.sha))
            .exists()
            .await?
        {
            return Ok(None);
        }

        let author = match incoming.author_email.as_deref().map(str::trim) {
            Some(email) if !email.is_empty() => {
                User::query()
                    .filter(User::email.eq(email.to_lowercase()))
                    .first()
                    .await?
            }
            _ => None,
        };
        let commit = create!(Commit {
            repository_id: self.id,
            user_id: author.map(|author| author.id),
            sha: &incoming.sha,
            message: incoming.message.trim(),
            author_name: &incoming.author_name,
            author_email: incoming.author_email.as_deref(),
            url: Some(incoming.url.unwrap_or_else(|| self.commit_url(&incoming.sha))),
            branch,
            committed_at: incoming.committed_at.unwrap_or_else(|| laravel::now().timestamp()),
        })
        .await?;

        for (path, change) in &incoming.files {
            create!(CommitFile {
                commit_id: commit.id,
                path,
                change: *change,
            })
            .await?;
        }

        let mut linked = Vec::new();
        for mention in references(&commit.message, &project.key, closing_words) {
            let Some(issue) = Issue::query()
                .filter(Issue::project_id.eq(project.id) & Issue::number.eq(mention.number))
                .lock_for_update()
                .first()
                .await?
            else {
                continue;
            };
            create!(IssueCommit {
                issue_id: issue.id,
                commit_id: commit.id,
                closes: mention.closes,
                user_id: None::<i64>,
            })
            .await?;
            linked.push((issue, mention.closes));
        }

        Ok(Some(linked))
    }
}

/// An issue a commit message mentions, such as `CRAB-12`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Reference {
    pub number: i32,
    /// Whether a closing word comes before it, as in "Fixes CRAB-12".
    pub closes: bool,
}

/// The words that say a commit fixes the issues after them, until an administrator changes them.
pub const CLOSING_WORDS: &str = "fix, fixes, fixed, close, closes, closed, resolve, resolves, resolved";

/// The issues of the project with `key` that `message` mentions, each once and in order.
///
/// A closing word fixes every reference in the list that follows it, so "Fixes CRAB-1, CRAB-2
/// and CRAB-3" fixes all three; any other word ends the list.
pub fn references(message: &str, key: &str, closing_words: &[String]) -> Vec<Reference> {
    let mut found: Vec<Reference> = Vec::new();
    let mut closing = false;

    for word in message.split_whitespace() {
        let word = word.trim_matches(|c: char| !c.is_alphanumeric() && c != '-');

        if closing_words.iter().any(|closer| word.eq_ignore_ascii_case(closer)) {
            closing = true;
        } else if let Some(number) = issue_number(word, key) {
            match found.iter_mut().find(|reference| reference.number == number) {
                Some(reference) => reference.closes |= closing,
                None => found.push(Reference {
                    number,
                    closes: closing,
                }),
            }
        } else if !word.is_empty() && !word.eq_ignore_ascii_case("and") {
            closing = false;
        }
    }

    found
}

/// The words of a comma-separated list, such as the closing words setting.
pub fn word_list(words: &str) -> Vec<String> {
    words
        .split(',')
        .map(|word| word.trim().to_lowercase())
        .filter(|word| !word.is_empty())
        .collect()
}

/// The number in `KEY-12`, when the key is the project's.
pub fn issue_number(word: &str, key: &str) -> Option<i32> {
    let (prefix, number) = word.rsplit_once('-')?;
    if !prefix.eq_ignore_ascii_case(key) || !number.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }

    number.parse().ok().filter(|&number| number > 0)
}
