use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::pushes;

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));
    // Push webhooks from a project's repository, signed with the project's secret.
    route.post("/projects/{project}/pushes", pushes::store);
}
