use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("announcements", |table| {
            table.id();
            // Empty for an announcement to every project.
            table.foreign_id("project_id").nullable().constrained().cascade_on_delete();
            table.foreign_id("user_id").nullable().references("users").null_on_delete();
            table.string("title");
            table.text("message");
            table.string("tone").default("info");
            // The least role that sees it; empty for everyone who can see the project.
            table.string("audience").nullable();
            table.timestamp("starts_at").nullable();
            table.timestamp("ends_at").nullable();
            table.boolean("dismissible").default(true);
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("announcement_dismissals", |table| {
            table.id();
            table.foreign_id("announcement_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.timestamps();

            table.unique(["announcement_id", "user_id"]);
        })
        .await
}
