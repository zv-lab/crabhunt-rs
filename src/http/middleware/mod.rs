mod handle_inertia_requests;

use laravel::auth::Auth;
use laravel::http::{Next, middleware};
use laravel::prelude::*;

pub use handle_inertia_requests::HandleInertiaRequests;

use crate::http::handlers::sessions;
use crate::models::User;

/// Signs out an account an administrator has turned off, even mid-session.
#[middleware]
pub async fn ensure_account_is_active(auth: Auth<User>, request: Request, next: Next) -> laravel::Result<Response> {
    if let Some(user) = auth.user().await?
        && user.is_disabled()
    {
        auth.logout().await?;

        return Ok(redirect!(sessions::create)
            .with(
                "status",
                "This account has been turned off. Ask an administrator to turn it back on.",
            )
            .into_response());
    }

    Ok(next.run(request).await)
}

#[middleware]
pub async fn example_middleware(request: Request, next: Next) -> Response {
    next.run(request).await
}
