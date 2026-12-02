use lavacrab_pluginkit::{Plugin, Setting, Settings, async_trait};
use serde_json::{Value, json};

/// A banner across the top of every page, such as for planned downtime or a new way of working.
pub struct Announcements;

#[async_trait]
impl Plugin for Announcements {
    fn key(&self) -> &'static str {
        "announcements"
    }

    fn name(&self) -> &'static str {
        "Announcements"
    }

    fn description(&self) -> &'static str {
        "Show a banner to everyone who signs in, such as planned downtime or a change in how the team works."
    }

    fn version(&self) -> &'static str {
        "1.0.0"
    }

    fn author(&self) -> Option<&'static str> {
        Some("CrabHunt")
    }

    fn settings(&self) -> Vec<Setting> {
        vec![
            Setting::textarea("message", "Message")
                .required()
                .max_length(280)
                .help("One or two sentences. Leave the banner off by turning the plugin off."),
            Setting::select(
                "tone",
                "Tone",
                &[
                    ("info", "Information"),
                    ("success", "Good news"),
                    ("warning", "Warning"),
                    ("danger", "Urgent"),
                ],
            ),
            Setting::text("link_text", "Link text").max_length(40),
            Setting::url("link_url", "Link address").help("Where the link leads, such as the full announcement."),
            Setting::toggle("dismissible", "Let people close it")
                .default(true)
                .help("A closed banner comes back when the message changes."),
        ]
    }

    async fn share(&self, settings: &Settings) -> laravel::Result<Option<Value>> {
        let message = settings.text("message");
        if message.is_empty() {
            return Ok(None);
        }

        Ok(Some(json!({
            "id": fingerprint(message),
            "message": message,
            "tone": settings.text("tone"),
            "link": (!settings.text("link_url").is_empty()).then(|| json!({
                "text": settings.text("link_text"),
                "url": settings.text("link_url"),
            })),
            "dismissible": settings.flag("dismissible"),
        })))
    }
}

/// Names a message, so closing one banner doesn't hide the next. FNV-1a keeps the name the same
/// across builds, unlike the standard library's hasher.
fn fingerprint(message: &str) -> String {
    let hash = message.bytes().fold(0xcbf2_9ce4_8422_2325_u64, |hash, byte| {
        (hash ^ u64::from(byte)).wrapping_mul(0x0100_0000_01b3)
    });
    format!("{hash:016x}")
}
