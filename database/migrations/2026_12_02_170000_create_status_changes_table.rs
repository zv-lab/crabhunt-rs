use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("status_changes", |table| {
            table.id();
            table.foreign_id("issue_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").nullable().references("users").null_on_delete();
            table.string("from_status");
            table.string("to_status");
            table.text("note").nullable();
            table.timestamps();

            table.index(["issue_id", "created_at"]);
        })
        .await
}
