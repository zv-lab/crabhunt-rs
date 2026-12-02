use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("attachments", |table| {
            table.id();
            table.foreign_id("issue_id").constrained().cascade_on_delete();
            table.foreign_id("comment_id").nullable().constrained().cascade_on_delete();
            table.foreign_id("user_id").nullable().references("users").null_on_delete();
            table.string("name");
            table.string("path");
            table.string("mime");
            table.big_integer("size");
            table.timestamps();

            table.index(["issue_id", "comment_id"]);
        })
        .await
}
