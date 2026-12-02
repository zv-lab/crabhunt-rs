use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;
use serde_json::json;

use crate::http::handlers::projects::IssueFilters;
use crate::http::resources::IssueSummary;
use crate::models::{Issue, IssuePolicy, Project, ProjectMember, ProjectPolicy, Status, User};

/// How many closed issues the board shows; the rest stay in the issue list.
const CLOSED_SHOWN: usize = 20;

#[derive(Serialize)]
struct Card {
    #[serde(flatten)]
    issue: IssueSummary,
    /// The columns the viewer may move this card to.
    moves: Vec<Status>,
}

#[derive(Serialize)]
struct Column {
    status: Status,
    total: usize,
    cards: Vec<Card>,
}

/// The project's issues as a board, a column for each status.
pub async fn index(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Query(filters): Query<IssueFilters>,
) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let role = ProjectMember::role_in(project.id, user.id).await?;
    let mut issues = Issue::query()
        .filter(Issue::project_id.eq(project.id))
        .filter(filters.narrowing(&user))
        .with(Issue::assignee)
        .order_by(Issue::updated_at.desc())
        .get()
        .await?;
    // The most pressing work rises to the top of each column; recent changes break ties.
    issues.sort_by_key(|issue| std::cmp::Reverse(issue.priority));

    let columns: Vec<Column> = Status::ALL
        .into_iter()
        .map(|status| {
            let in_column: Vec<Issue> = issues.extract_if(.., |issue| issue.status == status).collect();
            let total = in_column.len();
            let shown = if status == Status::Closed { CLOSED_SHOWN } else { total };
            let cards = in_column
                .into_iter()
                .take(shown)
                .map(|issue| Card {
                    moves: issue.moves(role, user.id),
                    issue: IssueSummary::new(&project, issue),
                })
                .collect();

            Column { status, total, cards }
        })
        .collect();

    let counts = json!({
        "all": Issue::query().filter(Issue::project_id.eq(project.id)).count().await?,
        "mine": Issue::query()
            .filter(Issue::project_id.eq(project.id) & Issue::assignee_id.eq(user.id))
            .count()
            .await?,
    });
    let can = json!({
        "update": user.can(ProjectPolicy::update, &project).await?,
        "report": user.can(IssuePolicy::create, &project).await?,
    });

    Ok(inertia::render(
        "Projects/Board",
        props! { project, columns, counts, filters, can },
    ))
}
