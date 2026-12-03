use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Issue, Project};

/// A commit pushed to a project's repository that mentions at least one of its issues.
#[model]
pub struct Commit {
    pub id: i64,
    pub project_id: i64,
    pub sha: String,
    pub message: String,
    pub author_name: String,
    pub author_email: Option<String>,
    /// The commit's page on the source host.
    pub url: Option<String>,
    /// The branch it was first pushed to, when it was pushed to a branch rather than a tag.
    pub branch: Option<String>,
    pub committed_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub project: BelongsTo<Project>,
}

impl Commit {
    /// The first seven characters of the hash, as source hosts show it.
    pub fn short_sha(&self) -> &str {
        self.sha.get(..7).unwrap_or(&self.sha)
    }
}

/// A commit that mentions an issue.
#[model]
pub struct IssueCommit {
    pub id: i64,
    pub issue_id: i64,
    pub commit_id: i64,
    /// Whether the message said the commit fixes the issue.
    pub closes: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub issue: BelongsTo<Issue>,
    #[belongs_to]
    pub commit: BelongsTo<Commit>,
}

/// An issue a commit message mentions, such as `CRAB-12`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Reference {
    pub number: i32,
    /// Whether a word like "fixes" comes before it, as in "Fixes CRAB-12".
    pub closes: bool,
}

const CLOSING_WORDS: [&str; 9] = [
    "fix", "fixes", "fixed", "close", "closes", "closed", "resolve", "resolves", "resolved",
];

/// The issues of the project with `key` that `message` mentions, each once and in order.
///
/// A closing word fixes every reference in the list that follows it, so "Fixes CRAB-1, CRAB-2
/// and CRAB-3" fixes all three; any other word ends the list.
pub fn references(message: &str, key: &str) -> Vec<Reference> {
    let mut found: Vec<Reference> = Vec::new();
    let mut closing = false;

    for word in message.split_whitespace() {
        let word = word.trim_matches(|c: char| !c.is_alphanumeric() && c != '-');

        if CLOSING_WORDS.iter().any(|closer| word.eq_ignore_ascii_case(closer)) {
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

fn issue_number(word: &str, key: &str) -> Option<i32> {
    let (prefix, number) = word.rsplit_once('-')?;
    if !prefix.eq_ignore_ascii_case(key) || !number.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }

    number.parse().ok().filter(|&number| number > 0)
}
