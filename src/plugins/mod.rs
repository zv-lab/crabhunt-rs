//! The plugins administrators can install from Manage → Plugins, through LavaCrab PluginKit.

mod announcements;

use lavacrab_pluginkit::PluginKit;

pub use announcements::Announcements;

pub fn kit() -> PluginKit {
    PluginKit::new().plugin(Announcements)
}
