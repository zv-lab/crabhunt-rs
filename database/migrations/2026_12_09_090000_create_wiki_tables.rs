use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("wiki_pages", |table| {
            table.id();
            table.foreign_id("project_id").constrained().cascade_on_delete();
            table.string("slug");
            table.string("title");
            table.text("body");
            // Whoever saved the current version; empty once they are deleted.
            table.foreign_id("user_id").nullable().references("users").null_on_delete();
            table.timestamps();

            table.unique(["project_id", "slug"]);
        })
        .await?;

    tx.schema()
        .create("wiki_revisions", |table| {
            table.id();
            table.foreign_id("wiki_page_id").constrained().cascade_on_delete();
            table.integer("number");
            table.foreign_id("user_id").nullable().references("users").null_on_delete();
            table.string("title");
            table.text("body");
            table.string("summary").nullable();
            // The number of the revision this one brought back, when it is a restore.
            table.integer("restored_from").nullable();
            table.timestamps();

            table.unique(["wiki_page_id", "number"]);
        })
        .await?;

    tx.schema()
        .create("wiki_files", |table| {
            table.id();
            table.foreign_id("wiki_page_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").nullable().references("users").null_on_delete();
            table.string("name");
            table.string("path");
            table.string("mime");
            table.big_integer("size");
            table.timestamps();
        })
        .await
}
