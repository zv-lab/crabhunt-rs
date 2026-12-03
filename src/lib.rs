mod app;
pub mod config;
mod console;
pub mod events;
pub mod http;
pub mod i18n;
pub mod install;
pub mod jobs;
pub mod listeners;
pub mod models;
pub mod notifications;
pub mod plugins;
pub mod routes;
#[path = "../database/seeders/mod.rs"]
pub mod seeders;
pub mod social;
pub mod testing;

pub use app::{configure, create};
