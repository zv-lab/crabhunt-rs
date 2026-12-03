use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::invalid;
use serde_json::{Value, json};

use crate::http::handlers::{project_announcements, wiki_searches};
use crate::http::toast::Toast;
use crate::models::{Announcement, AnnouncementDismissal, AnnouncementPolicy, Project, Role, Tone, User, UserPolicy};
use crate::plugins::announcements::ensure_on;

#[laravel::input]
#[validate(authenticated)]
pub struct AnnouncementForm {
    /// Empty for every project.
    project_id: Option<i64>,
    #[validate(required, max_length(80))]
    title: String,
    #[validate(required, max_length(2000))]
    message: String,
    tone: Tone,
    audience: Option<Role>,
    starts_at: Option<Timestamp>,
    ends_at: Option<Timestamp>,
    #[serde(default)]
    dismissible: bool,
}

impl AnnouncementForm {
    /// Checks what the rules can't: an end after the start, and a project the user writes for.
    async fn check(&self, user: &User) -> laravel::Result<()> {
        if let (Some(start), Some(end)) = (self.starts_at, self.ends_at)
            && end <= start
        {
            invalid!(ends_at => "The announcement has to come down after it goes up.");
        }
        if let Some(id) = self.project_id {
            Project::find(id).await?.or_abort(422)?;
        }
        if !Announcement::writable_by(user, self.project_id).await? {
            return Err(laravel::abort(403));
        }

        Ok(())
    }
}

/// Which project a new announcement starts on, when the form is opened from one.
#[laravel::query]
pub struct NewAnnouncement {
    project: Option<String>,
}

/// Every announcement, for administrators.
pub async fn index(Authenticated(admin): Authenticated<User>) -> laravel::Result<Page> {
    ensure_on().await?;
    admin.authorize(UserPolicy::manage, ()).await?;

    let announcements = Announcement::query()
        .with(Announcement::project)
        .order_by(Announcement::id.desc())
        .get()
        .await?;

    Ok(inertia::render(
        "Manage/Announcements",
        props! { announcements => rows(announcements).await? },
    ))
}

pub async fn create(
    Authenticated(user): Authenticated<User>,
    Query(opened_from): Query<NewAnnouncement>,
) -> laravel::Result<Page> {
    ensure_on().await?;
    let projects = Announcement::projects_writable_by(&user).await?;
    if projects.is_empty() && !user.is_admin {
        return Err(laravel::abort(403));
    }
    // Opened from a project's announcements, the form starts on that project.
    let project_id = opened_from
        .project
        .and_then(|key| projects.iter().find(|project| project.key == key))
        .map(|project| project.id);

    Ok(inertia::render(
        "Announcements/Create",
        props! {
            projects => choices(&projects),
            everywhere => user.is_admin,
            project_id,
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<AnnouncementForm>,
) -> laravel::Result<Redirect> {
    ensure_on().await?;
    form.check(&user).await?;

    let announcement = create!(Announcement {
        project_id: form.project_id,
        user_id: Some(user.id),
        title: form.title.trim(),
        message: form.message.trim(),
        tone: form.tone,
        audience: form.audience,
        starts_at: form.starts_at,
        ends_at: form.ends_at,
        dismissible: form.dismissible,
    })
    .await?;

    Toast::success("Announcement saved").flash()?;

    after_saving(&user, &announcement).await
}

pub async fn edit(Authenticated(user): Authenticated<User>, announcement: Announcement) -> laravel::Result<Page> {
    ensure_on().await?;
    user.authorize(AnnouncementPolicy::update, &announcement).await?;

    Ok(inertia::render(
        "Announcements/Edit",
        props! {
            projects => choices(&Announcement::projects_writable_by(&user).await?),
            everywhere => user.is_admin,
            announcement => json!({
                "id": announcement.id,
                "project_id": announcement.project_id,
                "title": announcement.title,
                "message": announcement.message,
                "tone": announcement.tone,
                "audience": announcement.audience,
                "starts_at": announcement.starts_at,
                "ends_at": announcement.ends_at,
                "dismissible": announcement.dismissible,
            }),
        },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut announcement: Announcement,
    Valid(form): Valid<AnnouncementForm>,
) -> laravel::Result<Redirect> {
    ensure_on().await?;
    user.authorize(AnnouncementPolicy::update, &announcement).await?;
    form.check(&user).await?;

    update!(announcement {
        project_id: form.project_id,
        title: form.title.trim(),
        message: form.message.trim(),
        tone: form.tone,
        audience: form.audience,
        starts_at: form.starts_at,
        ends_at: form.ends_at,
        dismissible: form.dismissible,
    })
    .await?;

    Toast::success("Announcement saved").flash()?;

    after_saving(&user, &announcement).await
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    announcement: Announcement,
) -> laravel::Result<Redirect> {
    ensure_on().await?;
    user.authorize(AnnouncementPolicy::delete, &announcement).await?;

    announcement.delete().await?;

    Toast::success("Announcement deleted").flash()?;

    Ok(Redirect::back())
}

/// Back to the list the announcement belongs in: every announcement for an administrator, or
/// the project's for its manager.
async fn after_saving(user: &User, announcement: &Announcement) -> laravel::Result<Redirect> {
    if user.is_admin {
        return Ok(redirect!(index));
    }
    let project = Project::find_or_fail(announcement.project_id.or_abort(403)?).await?;

    Ok(redirect!(project_announcements::index, &project))
}

/// The projects a form offers, by name.
fn choices(projects: &[Project]) -> Vec<Value> {
    projects
        .iter()
        .map(|project| json!({ "id": project.id, "key": project.key, "name": project.name }))
        .collect()
}

/// Announcements as the lists show them: where they are in their schedule, and how many people
/// closed them.
pub(crate) async fn rows(announcements: Vec<Announcement>) -> laravel::Result<Vec<Value>> {
    let ids: Vec<i64> = announcements.iter().map(|announcement| announcement.id).collect();
    let mut closed: HashMap<i64, usize> = HashMap::new();
    for dismissal in AnnouncementDismissal::query()
        .filter(AnnouncementDismissal::announcement_id.is_in(ids))
        .get()
        .await?
    {
        *closed.entry(dismissal.announcement_id).or_default() += 1;
    }
    let now = laravel::now().timestamp();

    Ok(announcements
        .into_iter()
        .map(|announcement| {
            json!({
                "id": announcement.id,
                "title": announcement.title,
                "message": wiki_searches::plain(&announcement.message),
                "tone": announcement.tone,
                "audience": announcement.audience,
                "project": announcement.project.as_ref().map(|project| json!({
                    "key": project.key,
                    "name": project.name,
                })),
                "phase": announcement.phase(now),
                "starts_at": announcement.starts_at,
                "ends_at": announcement.ends_at,
                "dismissible": announcement.dismissible,
                "dismissals": closed.get(&announcement.id).copied().unwrap_or_default(),
                "created_at": announcement.created_at,
            })
        })
        .collect())
}
