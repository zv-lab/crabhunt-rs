use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::models::{Project, ProjectMember, ProjectPolicy, User, WikiPage};

/// How many characters of text a result shows around the first match.
const EXCERPT: usize = 160;

#[laravel::query]
#[derive(Serialize)]
pub struct WikiSearch {
    #[default]
    #[validate(max_length(100))]
    q: String,
}

#[derive(Serialize)]
struct Found {
    slug: String,
    title: String,
    excerpt: String,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Query(search): Query<WikiSearch>,
) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let terms = search.q.trim();
    let results: Vec<Found> = if terms.is_empty() {
        Vec::new()
    } else {
        WikiPage::query()
            .filter(WikiPage::project_id.eq(project.id))
            .filter(db::any([
                WikiPage::title.contains(terms),
                WikiPage::body.contains(terms),
            ]))
            .order_by(WikiPage::title)
            .limit(50)
            .get()
            .await?
            .into_iter()
            .map(|page| Found {
                excerpt: excerpt(&page.body, terms),
                slug: page.slug,
                title: page.title,
            })
            .collect()
    };

    Ok(inertia::render(
        "Wiki/Search",
        props! {
            manages => user.can(ProjectPolicy::update, &project).await?,
            pages => WikiPage::links(project.id).await?,
            people => ProjectMember::people(project.id).await?,
            filters => search,
            results,
            project,
        },
    ))
}

/// The text around the first place the terms appear, or the start of the text when only the title matches.
fn excerpt(body: &str, terms: &str) -> String {
    let text: Vec<char> = plain(body).chars().collect();
    let fold = |c: char| c.to_lowercase().next().unwrap_or(c);
    let needle: Vec<char> = terms.chars().map(fold).collect();
    let at = text
        .windows(needle.len().max(1))
        .position(|window| window.iter().zip(&needle).all(|(a, b)| fold(*a) == *b))
        .unwrap_or(0);

    let mut start = at.saturating_sub(EXCERPT / 3);
    // Begin at a whole word rather than in the middle of one.
    while start > 0 && start < at && !text[start - 1].is_whitespace() {
        start += 1;
    }
    let end = (start + EXCERPT).min(text.len());
    let mut excerpt = text[start..end].iter().collect::<String>().trim().to_string();
    if start > 0 {
        excerpt.insert(0, '…');
    }
    if end < text.len() {
        excerpt.push('…');
    }

    excerpt
}

/// Markdown's words as people read them, without its marks.
pub(crate) fn plain(markdown: &str) -> String {
    let lines: Vec<String> = markdown
        .lines()
        .map(str::trim)
        // Blank lines and table rules such as `| --- | :-: |` carry no words.
        .filter(|line| !line.chars().all(|c| matches!(c, '|' | '-' | ':' | ' ')))
        .map(|line| inline(without_marker(line.trim_start_matches(['#', '>']).trim_start())))
        .collect();

    lines.join(" ").split_whitespace().collect::<Vec<_>>().join(" ")
}

/// A line without the bullet, number or task box that starts a list item.
fn without_marker(line: &str) -> &str {
    let line = ["- ", "* ", "+ "]
        .iter()
        .find_map(|marker| line.strip_prefix(marker))
        .or_else(|| {
            let digits = line.find(|c: char| !c.is_ascii_digit())?;
            (digits > 0).then(|| line[digits..].strip_prefix(". ")).flatten()
        })
        .unwrap_or(line);

    ["[ ] ", "[x] ", "[X] "]
        .iter()
        .find_map(|task| line.strip_prefix(task))
        .unwrap_or(line)
}

/// Text with links reduced to what they show and emphasis, code and table marks dropped.
fn inline(mut rest: &str) -> String {
    let mut text = String::with_capacity(rest.len());

    while let Some(c) = rest.chars().next() {
        if let Some(inner) = rest.strip_prefix("[[").and_then(|after| after.split_once("]]")) {
            let (link, after) = inner;
            let shown = link
                .split_once('|')
                .map_or_else(|| link.rsplit('/').next().unwrap_or(link), |(_, label)| label);
            text.push_str(shown);
            rest = after;
            continue;
        }
        if let Some((shown, after)) = markdown_link(rest) {
            text.push_str(shown);
            rest = after;
            continue;
        }

        match c {
            '*' | '`' | '~' => {}
            '|' => text.push(' '),
            _ => text.push(c),
        }
        rest = &rest[c.len_utf8()..];
    }

    text
}

/// What `[text](address)` or `![caption](address)` at the start shows, and the text after it.
fn markdown_link(text: &str) -> Option<(&str, &str)> {
    let text = text.strip_prefix('!').unwrap_or(text).strip_prefix('[')?;
    let (shown, after) = text.split_once("](")?;
    let (_, after) = after.split_once(')')?;

    Some((shown, after))
}
