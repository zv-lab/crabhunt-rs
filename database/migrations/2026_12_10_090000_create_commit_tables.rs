use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("projects", |table| {
            // Signs the push webhooks the project's repository sends; empty until a manager connects it.
            table.text("webhook_secret").nullable();
            table.timestamp("last_push_at").nullable();
        })
        .await?;

    tx.schema()
        .create("commits", |table| {
            table.id();
            table.foreign_id("project_id").constrained().cascade_on_delete();
            table.string("sha");
            table.text("message");
            table.string("author_name");
            table.string("author_email").nullable();
            table.string("url").nullable();
            table.string("branch").nullable();
            table.timestamp("committed_at");
            table.timestamps();

            table.unique(["project_id", "sha"]);
        })
        .await?;

    tx.schema()
        .create("issue_commits", |table| {
            table.id();
            table.foreign_id("issue_id").constrained().cascade_on_delete();
            table.foreign_id("commit_id").constrained().cascade_on_delete();
            // Whether the commit message said it fixes the issue, rather than only mentioning it.
            table.boolean("closes").default(false);
            table.timestamps();

            table.unique(["issue_id", "commit_id"]);
        })
        .await
}
