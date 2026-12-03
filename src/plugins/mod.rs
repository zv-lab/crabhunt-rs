//! The plugins administrators can install from Manage → Plugins, through LavaCrab PluginKit.

pub mod announcements;
pub mod source_control;
pub mod wasm;

use lavacrab_pluginkit::PluginKit;

pub use announcements::Announcements;
pub use source_control::SourceControl;

pub fn kit() -> PluginKit {
    PluginKit::new()
        .plugin(Announcements)
        .plugin(SourceControl)
        .source(wasm::host())
}
