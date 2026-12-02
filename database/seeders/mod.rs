use laravel::db::seeder;
use laravel::model::create;

use crate::models::User;

mod demo;

pub use demo::{add_demo, demo};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let user = create!(User::factory() {
        name: "Test User",
        email: "test@example.com",
        is_admin: true,
    })
    .await?;

    add_demo(Some(&user)).await
}
