use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("notifications", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.foreign_id("issue_id").constrained().cascade_on_delete();
            table.foreign_id("actor_id").nullable().references("users").null_on_delete();
            table.string("kind");
            table.string("status").nullable();
            table.timestamp("read_at").nullable();
            table.timestamps();

            table.index(["user_id", "read_at"]);
        })
        .await
}
