use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("projects", |table| {
            table.id();
            table.string("key").unique();
            table.string("name");
            table.text("description").nullable();
            table.string("visibility").default("private");
            table.timestamps();
        })
        .await
}
