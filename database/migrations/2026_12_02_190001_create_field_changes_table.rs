use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("field_changes", |table| {
            table.id();
            table.foreign_id("issue_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").nullable().references("users").null_on_delete();
            table.string("field");
            table.text("old_value").nullable();
            table.text("new_value").nullable();
            table.timestamps();

            table.index(["issue_id", "created_at"]);
        })
        .await
}
