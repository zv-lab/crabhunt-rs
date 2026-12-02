use laravel::db::{self, col};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::{Dates, Timestamp};
use serde::Serialize;

use crate::http::handlers::manage_users::Account;
use crate::http::resources::ProjectSummary;
use crate::models::{Issue, Priority, Project, Status, User, UserPolicy};

/// How many projects and new accounts the overview lists.
const SHOWN: usize = 6;

/// How far back the overview counts new issues and accounts.
const RECENT_DAYS: i64 = 7;

#[derive(db::FromRow)]
struct StatusCount {
    status: Status,
    issues: i64,
}

#[derive(Default, Serialize)]
struct Accounts {
    active: usize,
    admins: usize,
    disabled: usize,
    single_sign_on: usize,
    /// Joined in the last week.
    recent: usize,
}

#[derive(Default, Serialize)]
struct Issues {
    new: usize,
    in_progress: usize,
    resolved: usize,
    closed: usize,
    /// Reported in the last week.
    recent: usize,
    /// Still new or in progress with nobody on them.
    unassigned: usize,
    /// Still new or in progress at the highest priority.
    urgent: usize,
}

/// The whole site at a glance, for administrators.
pub async fn show(Authenticated(admin): Authenticated<User>) -> laravel::Result<Page> {
    admin.authorize(UserPolicy::manage, ()).await?;
    let week_ago: Timestamp = laravel::now().minus(RECENT_DAYS.days()).into();

    let users = User::query().order_by(User::created_at.desc()).get().await?;
    let accounts = Accounts {
        active: users.iter().filter(|user| !user.is_disabled()).count(),
        admins: users.iter().filter(|user| user.is_admin && !user.is_disabled()).count(),
        disabled: users.iter().filter(|user| user.is_disabled()).count(),
        single_sign_on: users.iter().filter(|user| user.provider.is_some()).count(),
        recent: users.iter().filter(|user| user.created_at > week_ago).count(),
    };
    let newest: Vec<Account> = users.iter().take(SHOWN).map(Account::from).collect();

    let mut issues = Issues::default();
    let counts: Vec<StatusCount> = db::table("issues")
        .select(("status", col("*").count().alias("issues")))
        .group_by(["status"])
        .get()
        .await?;
    for count in counts {
        let issues_in = usize::try_from(count.issues).unwrap_or_default();
        match count.status {
            Status::New => issues.new = issues_in,
            Status::InProgress => issues.in_progress = issues_in,
            Status::Resolved => issues.resolved = issues_in,
            Status::Closed => issues.closed = issues_in,
        }
    }
    let open = Issue::status.is_in([Status::New, Status::InProgress]);
    let count = |issues: u64| usize::try_from(issues).unwrap_or_default();
    issues.recent = count(Issue::query().filter(Issue::created_at.gt(week_ago)).count().await?);
    issues.unassigned = count(
        Issue::query()
            .filter(open.clone() & Issue::assignee_id.is_null())
            .count()
            .await?,
    );
    issues.urgent = count(
        Issue::query()
            .filter(open & Issue::priority.eq(Priority::Urgent))
            .count()
            .await?,
    );

    let projects = Project::query().get().await?;
    let project_total = projects.len();
    let mut projects = ProjectSummary::list(projects, &admin).await?;
    projects.sort_by_key(|project| std::cmp::Reverse(project.last_activity()));
    projects.truncate(SHOWN);

    Ok(inertia::render(
        "Manage/Overview",
        props! { accounts, issues, projects, project_total, newest },
    ))
}
