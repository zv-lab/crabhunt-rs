//! The plugins administrators can install from Manage → Plugins, through LavaCrab PluginKit.

pub mod announcements;
pub mod wasm;

use lavacrab_pluginkit::PluginKit;

pub use announcements::Announcements;

pub fn kit() -> PluginKit {
    PluginKit::new().plugin(Announcements).source(wasm::host())
}
