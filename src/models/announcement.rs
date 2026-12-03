use std::collections::{HashMap, HashSet};

use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::models::{Project, ProjectMember, Role, User, Visibility};
use crate::plugins::announcements;

/// The colour of a banner, from routine news to something everyone must read.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Tone {
    #[default]
    Info,
    Success,
    Warning,
    Danger,
}

/// Where an announcement is in its schedule.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Phase {
    Scheduled,
    Live,
    Ended,
}

/// A banner at the top of every page, or of one project's pages, for the people it is meant for.
#[model]
pub struct Announcement {
    pub id: i64,
    /// Empty for an announcement to every project.
    pub project_id: Option<i64>,
    /// Who wrote it; empty once they are deleted.
    pub user_id: Option<i64>,
    pub title: String,
    /// Markdown.
    pub message: String,
    #[default]
    pub tone: Tone,
    /// The least role that sees it; empty for everyone who can see the project.
    pub audience: Option<Role>,
    pub starts_at: Option<Timestamp>,
    pub ends_at: Option<Timestamp>,
    #[default]
    pub dismissible: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub project: BelongsTo<Option<Project>>,
}

/// Someone who closed an announcement, so it stays closed for them.
#[model]
pub struct AnnouncementDismissal {
    pub id: i64,
    pub announcement_id: i64,
    pub user_id: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl Announcement {
    pub fn phase(&self, now: Timestamp) -> Phase {
        if self.starts_at.is_some_and(|start| now < start) {
            Phase::Scheduled
        } else if self.ends_at.is_some_and(|end| end <= now) {
            Phase::Ended
        } else {
            Phase::Live
        }
    }

    /// The banners `user` sees now, newest first, as the pages show them: running, meant for
    /// them and not closed by them. One for a project shows only on that project's pages.
    pub async fn banners_for(user: &User) -> laravel::Result<Vec<Value>> {
        let now = laravel::now().timestamp();
        let live: Vec<Self> = Self::query()
            .with(Self::project)
            .order_by(Self::id.desc())
            .get()
            .await?
            .into_iter()
            .filter(|announcement| announcement.phase(now) == Phase::Live)
            .collect();
        if live.is_empty() {
            return Ok(Vec::new());
        }

        let closed: HashSet<i64> = AnnouncementDismissal::query()
            .filter(AnnouncementDismissal::user_id.eq(user.id))
            .get()
            .await?
            .into_iter()
            .map(|dismissal| dismissal.announcement_id)
            .collect();
        let roles: HashMap<i64, Role> = ProjectMember::query()
            .filter(ProjectMember::user_id.eq(user.id))
            .get()
            .await?
            .into_iter()
            .map(|member| (member.project_id, member.role))
            .collect();

        Ok(live
            .into_iter()
            .filter(|announcement| !closed.contains(&announcement.id) && announcement.reaches(user, &roles))
            .map(|announcement| {
                json!({
                    "id": announcement.id,
                    "title": announcement.title,
                    "message": announcement.message,
                    "tone": announcement.tone,
                    "ends_at": announcement.ends_at,
                    "dismissible": announcement.dismissible,
                    "project": announcement.project.as_ref().map(|project| &project.key),
                })
            })
            .collect())
    }

    /// Whether the announcement is meant for `user`, given their role in each of their projects.
    fn reaches(&self, user: &User, roles: &HashMap<i64, Role>) -> bool {
        if user.is_admin {
            return true;
        }

        match (self.project.as_ref(), self.audience) {
            // To everyone: whoever reaches the least role in any of their projects.
            (None, None) => true,
            (None, Some(least)) => roles.values().any(|&role| role >= least),
            (Some(project), None) => project.visibility == Visibility::Public || roles.contains_key(&project.id),
            (Some(project), Some(least)) => roles.get(&project.id).is_some_and(|&role| role >= least),
        }
    }

    /// Whether `user` may write announcements for the project, or for every project when there is
    /// none: administrators always, and the project's managers unless the plugin keeps it to
    /// administrators.
    pub async fn writable_by(user: &User, project_id: Option<i64>) -> laravel::Result<bool> {
        if user.is_admin {
            return Ok(true);
        }
        let Some(project_id) = project_id else {
            return Ok(false);
        };

        Ok(announcements::managers_may_write().await?
            && ProjectMember::role_in(project_id, user.id).await? == Some(Role::Manager))
    }

    /// The projects whose announcements `user` may write: all of them for an administrator.
    pub async fn projects_writable_by(user: &User) -> laravel::Result<Vec<Project>> {
        let projects = Project::query().order_by(Project::name).get().await?;
        if user.is_admin {
            return Ok(projects);
        }
        if !announcements::managers_may_write().await? {
            return Ok(Vec::new());
        }

        let managed: HashSet<i64> = ProjectMember::query()
            .filter(ProjectMember::user_id.eq(user.id) & ProjectMember::role.eq(Role::Manager))
            .get()
            .await?
            .into_iter()
            .map(|member| member.project_id)
            .collect();

        Ok(projects
            .into_iter()
            .filter(|project| managed.contains(&project.id))
            .collect())
    }
}

pub struct AnnouncementPolicy;

#[policy]
impl AnnouncementPolicy {
    pub async fn update(user: &User, announcement: &Announcement) -> laravel::Result<bool> {
        Announcement::writable_by(user, announcement.project_id).await
    }

    pub async fn delete(user: &User, announcement: &Announcement) -> laravel::Result<bool> {
        Announcement::writable_by(user, announcement.project_id).await
    }
}

#[factory(Announcement)]
pub struct AnnouncementFactory;

impl AnnouncementFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Announcement> {
        create!(Announcement {
            title: format!("About the {}", fake.word()),
            message: fake.paragraph(),
        })
    }
}
