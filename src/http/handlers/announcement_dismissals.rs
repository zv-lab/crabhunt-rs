use laravel::model::create;
use laravel::prelude::*;

use crate::models::{Announcement, AnnouncementDismissal, User};
use crate::plugins::announcements::ensure_on;

/// Closes an announcement for the user, for good.
pub async fn store(Authenticated(user): Authenticated<User>, announcement: Announcement) -> laravel::Result<Redirect> {
    ensure_on().await?;
    if !announcement.dismissible {
        return Err(laravel::abort(403));
    }

    let closed = AnnouncementDismissal::query()
        .filter(AnnouncementDismissal::announcement_id.eq(announcement.id) & AnnouncementDismissal::user_id.eq(user.id))
        .exists()
        .await?;
    if !closed {
        create!(AnnouncementDismissal {
            announcement_id: announcement.id,
            user_id: user.id,
        })
        .await?;
    }

    Ok(Redirect::back())
}
