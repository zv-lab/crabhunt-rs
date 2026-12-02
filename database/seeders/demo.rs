//! A demo workspace built from public issues and pull requests on `laravel/rust-framework` and
//! `laravel/rust`, snapshotted in `demo.json`. Everyone keeps the name they use on GitHub but gets
//! an `example.com` address and no password, so nobody can sign in as them, and no email reaches
//! them.

use std::collections::HashMap;

use laravel::db::{self, seeder};
use laravel::model::{self, create};
use laravel::time::Timestamp;
use serde::Deserialize;

use crate::models::{Category, Issue, Priority, Project, ProjectMember, Role, Severity, Status, User, Visibility};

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

/// Adds the demo projects with `manager` running them, unless they are already there.
pub async fn add_demo(manager: Option<&User>) -> laravel::Result<()> {
    let snapshot: Snapshot = serde_json::from_str(include_str!("demo.json"))?;
    let keys: Vec<&str> = snapshot.projects.iter().map(|project| project.key.as_str()).collect();
    if Project::query().filter(Project::key.is_in(keys)).exists().await? {
        return Ok(());
    }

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
