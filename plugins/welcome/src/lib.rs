//! Welcomes every new issue with a comment, in words an administrator chooses.
//!
//! ```sh
//! cargo build --release --target wasm32-wasip2
//! # then upload target/wasm32-wasip2/release/crabhunt_plugin_welcome.wasm in Manage → Plugins
//! ```

use lavacrab_plugin_sdk::{Event, Manifest, Plugin, Setting, actions, settings};
use serde_json::{Value, json};

struct Welcome;

impl Plugin for Welcome {
    fn manifest() -> Manifest {
        Manifest::new(
            "welcome",
            "Welcome",
            env!("CARGO_PKG_VERSION"),
            "Thanks people for every issue they report, with a comment in words you choose.",
        )
        .author("CrabHunt")
        .setting(
            Setting::textarea("message", "Message")
                .default("Thanks for reporting this, :name! We'll take a look soon.")
                .required()
                .max_length(1000)
                .help(":name becomes the reporter's name, :issue the issue's reference."),
        )
        .event("issue.created")
        .capability("issues.comment")
    }

    fn on_event(event: Event) -> Result<(), String> {
        let created: Value = event.json()?;
        let body = settings::text("message")
            .replace(":name", created["actor"].as_str().unwrap_or("there"))
            .replace(":issue", created["issue"]["reference"].as_str().unwrap_or_default());

        actions::call("issues.comment", &json!({ "issue": created["issue"]["id"], "body": body }))?;

        Ok(())
    }
}

lavacrab_plugin_sdk::plugin!(Welcome);
