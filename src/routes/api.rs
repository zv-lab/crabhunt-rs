use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::pushes;

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));
    // Push webhooks from a repository, signed with the repository's secret.
    route.post("/repositories/{repository}/pushes", pushes::store);
}
