use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;

use crate::http::toast::Toast;
use crate::models::{Notification, User};

/// Notifications picked on the inbox page. Only the user's own are ever touched, whatever ids arrive.
#[laravel::input]
#[validate(authenticated)]
pub struct Selection {
    #[validate(required, min_items(1), max_items(100))]
    pub ids: Vec<i64>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct ReadSelection {
    /// Every unread notification when left out.
    #[validate(min_items(1), max_items(100))]
    ids: Option<Vec<i64>>,
}

/// Marks the picked notifications as read, or every unread one.
pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<ReadSelection>,
) -> laravel::Result<Redirect> {
    let unread = Notification::query().filter(Notification::user_id.eq(user.id) & Notification::read_at.is_null());

    match form.ids {
        Some(ids) => {
            update!(unread.filter(Notification::id.is_in(ids)) {
                read_at: laravel::now(),
            })
            .await?;
            Toast::success("Marked as read").flash()?;
        }
        None => {
            update!(unread {
                read_at: laravel::now(),
            })
            .await?;
            Toast::success("All caught up")
                .description("Every notification is marked as read.")
                .flash()?;
        }
    }

    Ok(Redirect::back())
}

/// Marks the picked notifications as unread again, to come back to them later.
pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<Selection>,
) -> laravel::Result<Redirect> {
    update!(Notification::query().filter(Notification::user_id.eq(user.id) & Notification::id.is_in(form.ids)) {
        read_at: None::<Timestamp>,
    })
    .await?;
    Toast::info("Marked as unread").flash()?;

    Ok(Redirect::back())
}
