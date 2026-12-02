use laravel::db::{self, AnyTransaction};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.boolean("is_admin").default(false);
            table.timestamp("disabled_at").nullable();
        })
        .await?;

    // Sites installed before accounts could be managed keep their first account in charge.
    db::query!("UPDATE users SET is_admin = TRUE WHERE id = (SELECT MIN(id) FROM users)")
        .statement()
        .await?;

    Ok(())
}
