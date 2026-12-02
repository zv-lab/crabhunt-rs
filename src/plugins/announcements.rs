use laravel::time::Timestamp;
use lavacrab_pluginkit::{Plugin, Setting, Settings, async_trait};
use serde_json::{Value, json};

/// A banner across the top of every page, such as for planned downtime or a new way of working,
/// shown straight away or between two moments.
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
        "Put a banner on every page for planned downtime, a release or a new way of working, and schedule when it shows."
    }

    fn version(&self) -> &'static str {
        "2.0.0"
    }

    fn author(&self) -> Option<&'static str> {
        Some("CrabHunt")
    }

    fn settings(&self) -> Vec<Setting> {
        vec![
            Setting::text("headline", "Headline")
                .max_length(60)
                .help("A few words in bold before the message, such as Planned maintenance."),
            Setting::select(
                "tone",
                "Tone",
                &[
                    ("info", "Information"),
                    ("success", "Good news"),
                    ("warning", "Heads-up"),
                    ("danger", "Urgent"),
                ],
            ),
            Setting::textarea("message", "Message")
                .required()
                .max_length(280)
                .help("One or two sentences everyone sees at the top of each page."),
            Setting::datetime("starts_at", "Show from").help("Leave empty to show it straight away."),
            Setting::datetime("ends_at", "Show until").help("Leave empty to keep it up until you turn the plugin off."),
            Setting::text("link_text", "Link text").max_length(40),
            Setting::url("link_url", "Link address").help("Where the link leads, such as the full announcement."),
            Setting::toggle("dismissible", "Let people close it")
                .default(true)
                .help("A closed banner comes back when the announcement changes."),
        ]
    }

    async fn share(&self, settings: &Settings) -> laravel::Result<Option<Value>> {
        let message = settings.text("message");
        if message.is_empty() || !is_showing(settings, laravel::now().timestamp()) {
            return Ok(None);
        }
        let headline = settings.text("headline");

        Ok(Some(json!({
            "id": fingerprint(&[headline, message, settings.text("ends_at")]),
            "headline": (!headline.is_empty()).then_some(headline),
            "message": message,
            "tone": settings.text("tone"),
            "ends_at": settings.time("ends_at"),
            "link": (!settings.text("link_url").is_empty()).then(|| json!({
                "text": settings.text("link_text"),
                "url": settings.text("link_url"),
            })),
            "dismissible": settings.flag("dismissible"),
        })))
    }
}

/// Whether `now` falls within the schedule, which is open on any side left empty.
fn is_showing(settings: &Settings, now: Timestamp) -> bool {
    settings.time("starts_at").is_none_or(|start| start <= now) && settings.time("ends_at").is_none_or(|end| now < end)
}

/// Names an announcement, so closing one banner doesn't hide the next. FNV-1a keeps the name the
/// same across builds, unlike the standard library's hasher.
fn fingerprint(parts: &[&str]) -> String {
    let hash = parts
        .iter()
        .flat_map(|part| part.bytes().chain([0]))
        .fold(0xcbf2_9ce4_8422_2325_u64, |hash, byte| {
            (hash ^ u64::from(byte)).wrapping_mul(0x0100_0000_01b3)
        });
    format!("{hash:016x}")
}
