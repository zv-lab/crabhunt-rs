use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("comments", |table| {
            // The key of the plugin that posted the comment; such comments have no user.
            table.string("plugin").nullable();
        })
        .await
}
