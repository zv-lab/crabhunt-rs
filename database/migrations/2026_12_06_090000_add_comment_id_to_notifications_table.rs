use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("notifications", |table| {
            // The comment a reply or mention came in, so the inbox can quote it and open the issue at it.
            table.foreign_id("comment_id").nullable().references("comments").null_on_delete();
        })
        .await
}
