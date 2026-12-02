//! A demo workspace built from public issues and pull requests on `laravel/rust-framework` and
//! `laravel/rust`, snapshotted in `demo.json`. Everyone keeps the name they use on GitHub but gets
//! an `example.com` address and no password, so nobody can sign in as them, and no email reaches
//! them. Each demo project also gets a small wiki, written from the projects' own documentation,
//! in `wiki/`.

use std::collections::HashMap;

use laravel::db::{self, seeder};
use laravel::model::{self, create};
use laravel::time::{Dates, Timestamp, ToSpan};
use serde::Deserialize;

use crate::models::{
    Category, Issue, Priority, Project, ProjectMember, Role, Severity, Status, User, Visibility, WikiPage, WikiRevision,
};

#[derive(Deserialize)]
struct Snapshot {
    people: Vec<Person>,
    projects: Vec<DemoProject>,
}

#[derive(Deserialize)]
struct Person {
    login: String,
    name: String,
}

#[derive(Deserialize)]
struct DemoProject {
    key: String,
    name: String,
    description: String,
    repository: String,
    issues: Vec<DemoIssue>,
}

#[derive(Deserialize)]
struct DemoIssue {
    title: String,
    url: String,
    pull_request: bool,
    category: Category,
    priority: Priority,
    severity: Severity,
    status: Status,
    reporter: String,
    assignee: Option<String>,
    created_at: Timestamp,
}

/// `db:seed demo`: the demo projects, managed by nobody in particular.
#[seeder(without_events)]
pub async fn demo() -> laravel::Result<()> {
    add_demo(None).await
}

/// Adds the demo projects with `manager` running them, unless they are already there, then any of
/// their wiki pages that are missing.
pub async fn add_demo(manager: Option<&User>) -> laravel::Result<()> {
    let snapshot: Snapshot = serde_json::from_str(include_str!("demo.json"))?;
    let keys: Vec<&str> = snapshot.projects.iter().map(|project| project.key.as_str()).collect();
    if !Project::query().filter(Project::key.is_in(keys)).exists().await? {
        add_projects(&snapshot, manager).await?;
    }

    add_wiki(manager).await
}

async fn add_projects(snapshot: &Snapshot, manager: Option<&User>) -> laravel::Result<()> {
    // Nothing here is news: muting events keeps the demo from filling inboxes.
    model::without_events(db::transaction(async |_| {
        let mut people = HashMap::new();
        for person in &snapshot.people {
            let email = format!("{}@example.com", person.login.to_lowercase());
            let user = match User::query().filter(User::email.eq(&email)).first().await? {
                Some(user) => user,
                None => {
                    create!(User {
                        name: &person.name,
                        email
                    })
                    .await?
                }
            };
            people.insert(person.login.as_str(), user.id);
        }

        for demo in &snapshot.projects {
            add_project(demo, &people, manager).await?;
        }

        Ok::<_, laravel::Error>(())
    }))
    .await
}

async fn add_project(demo: &DemoProject, people: &HashMap<&str, i64>, manager: Option<&User>) -> laravel::Result<()> {
    let project = create!(Project {
        key: &demo.key,
        name: &demo.name,
        description: format!("{} A demo built from its GitHub repository.", demo.description),
        repository_url: format!("https://github.com/{}", demo.repository),
        visibility: Visibility::Public,
        last_issue_number: demo.issues.len() as i32,
    })
    .await?;

    // Whoever opened a pull request works on the project; everyone else reports to it.
    let mut roles: HashMap<i64, Role> = HashMap::new();
    for issue in &demo.issues {
        let role = if issue.pull_request {
            Role::Developer
        } else {
            Role::Reporter
        };
        roles
            .entry(people[issue.reporter.as_str()])
            .and_modify(|current| *current = (*current).max(role))
            .or_insert(role);
    }
    if let Some(manager) = manager {
        roles.insert(manager.id, Role::Manager);
    }
    for (user_id, role) in roles {
        create!(ProjectMember {
            project_id: project.id,
            user_id,
            role,
        })
        .await?;
    }

    for (number, issue) in (1..).zip(&demo.issues) {
        let kind = if issue.pull_request { "pull request" } else { "issue" };
        create!(Issue {
            project_id: project.id,
            number,
            title: &issue.title,
            description: format!("Imported from the {kind} on GitHub: {}", issue.url),
            category: issue.category,
            priority: issue.priority,
            severity: issue.severity,
            status: issue.status,
            reporter_id: people[issue.reporter.as_str()],
            assignee_id: issue.assignee.as_deref().map(|login| people[login]),
            created_at: issue.created_at,
            updated_at: issue.created_at,
        })
        .await?;
    }

    Ok(())
}

/// A demo wiki page: its versions from the first draft to the page as it reads today, each a
/// Markdown file whose first line is `# Title`, with what that version changed.
struct DemoPage {
    project: &'static str,
    slug: &'static str,
    versions: &'static [(&'static str, &'static str)],
}

const WIKI: &[DemoPage] = &[
    DemoPage {
        project: "LRF",
        slug: "home",
        versions: &[
            ("First outline", include_str!("wiki/lrf/home.draft.md")),
            (
                "Add the reading guide and ground rules",
                include_str!("wiki/lrf/home.md"),
            ),
        ],
    },
    DemoPage {
        project: "LRF",
        slug: "architecture",
        versions: &[("Map the crates", include_str!("wiki/lrf/architecture.md"))],
    },
    DemoPage {
        project: "LRF",
        slug: "request-lifecycle",
        versions: &[("Summarise the lifecycle", include_str!("wiki/lrf/request-lifecycle.md"))],
    },
    DemoPage {
        project: "LRF",
        slug: "contributing",
        versions: &[
            ("Stub", include_str!("wiki/lrf/contributing.draft.md")),
            ("Turn it into a checklist", include_str!("wiki/lrf/contributing.md")),
        ],
    },
    DemoPage {
        project: "LRF",
        slug: "triage",
        versions: &[("Write down how we sort issues", include_str!("wiki/lrf/triage.md"))],
    },
    DemoPage {
        project: "LRF",
        slug: "open-themes",
        versions: &[("Group the open issues", include_str!("wiki/lrf/open-themes.md"))],
    },
    DemoPage {
        project: "LRF",
        slug: "releases",
        versions: &[("Explain 0.x versioning", include_str!("wiki/lrf/releases.md"))],
    },
    DemoPage {
        project: "LR",
        slug: "home",
        versions: &[
            ("First outline", include_str!("wiki/lr/home.draft.md")),
            ("List the pages and a quick start", include_str!("wiki/lr/home.md")),
        ],
    },
    DemoPage {
        project: "LR",
        slug: "getting-started",
        versions: &[("From install to first run", include_str!("wiki/lr/getting-started.md"))],
    },
    DemoPage {
        project: "LR",
        slug: "directory-structure",
        versions: &[("Explain the layout", include_str!("wiki/lr/directory-structure.md"))],
    },
    DemoPage {
        project: "LR",
        slug: "development-workflow",
        versions: &[(
            "Daily commands and checks",
            include_str!("wiki/lr/development-workflow.md"),
        )],
    },
    DemoPage {
        project: "LR",
        slug: "deployment-checklist",
        versions: &[(
            "Checklist from the deployment guide",
            include_str!("wiki/lr/deployment-checklist.md"),
        )],
    },
    DemoPage {
        project: "LR",
        slug: "windows-notes",
        versions: &[("Collect the Windows reports", include_str!("wiki/lr/windows-notes.md"))],
    },
];

/// Adds the demo wiki pages that are missing, written by `manager` or else the first admin. With
/// neither, nobody could have written them, so there is no wiki.
async fn add_wiki(manager: Option<&User>) -> laravel::Result<()> {
    let admin;
    let author = match manager {
        Some(manager) => manager,
        None => {
            admin = User::query()
                .filter(User::is_admin.eq(true))
                .order_by(User::id)
                .first()
                .await?;
            match &admin {
                Some(admin) => admin,
                None => return Ok(()),
            }
        }
    };

    model::without_events(db::transaction(async |_| {
        for (age, demo) in (0..).zip(WIKI) {
            let Some(project) = Project::query().filter(Project::key.eq(demo.project)).first().await? else {
                continue;
            };
            if WikiPage::find_by_slug(project.id, demo.slug).await?.is_none() {
                add_page(&project, demo, author, age).await?;
            }
        }

        Ok::<_, laravel::Error>(())
    }))
    .await
}

/// Writes a page with its history: the newest version `age` days ago, earlier ones a few days apart.
async fn add_page(project: &Project, demo: &DemoPage, author: &User, age: i64) -> laravel::Result<()> {
    let newest = demo.versions.len() - 1;
    let written = |version: usize| {
        let days_before = 1 + age + 4 * (newest - version) as i64;
        laravel::now().minus(days_before.days()).timestamp()
    };
    let (title, body) = split_title(demo.versions[newest].1);

    let page = create!(WikiPage {
        project_id: project.id,
        slug: demo.slug,
        title,
        body,
        user_id: Some(author.id),
        created_at: written(0),
        updated_at: written(newest),
    })
    .await?;

    for (version, (summary, text)) in demo.versions.iter().enumerate() {
        let (title, body) = split_title(text);
        create!(WikiRevision {
            wiki_page_id: page.id,
            number: version as i32 + 1,
            user_id: Some(author.id),
            title,
            body,
            summary: Some(*summary),
            created_at: written(version),
            updated_at: written(version),
        })
        .await?;
    }

    Ok(())
}

/// The title from a file's leading `# Title` line, and the Markdown after it.
fn split_title(text: &str) -> (&str, &str) {
    let (heading, body) = text.split_once('\n').unwrap_or((text, ""));

    (heading.trim_start_matches('#').trim(), body.trim())
}
