use laravel::db::AnyTransaction;

// laravel-rust 0.2 indexes new `jobs` tables on (queue, id), which the queue polls in order. Older
// databases only have the index on queue, and a fresh one already has the new index.
pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.query("CREATE INDEX IF NOT EXISTS jobs_queue_id_index ON jobs (queue, id)")
        .statement()
        .await?;
    tx.query("DROP INDEX IF EXISTS jobs_queue_index").statement().await?;

    Ok(())
}
