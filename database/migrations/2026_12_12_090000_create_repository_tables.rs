use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("repositories", |table| {
            table.id();
            table.foreign_id("project_id").constrained().cascade_on_delete();
            table.string("name");
            table.string("host");
            // The repository's page on its host, such as https://github.com/owner/name.
            table.string("url");
            // Comma-separated branches whose commits are kept; `*` keeps every branch.
            table.string("branches").default("main");
            table.text("webhook_secret").nullable();
            // Reads a private repository's history from the host's API.
            table.text("access_token").nullable();
            table.timestamp("last_push_at").nullable();
            table.timestamp("imported_at").nullable();
            table.text("import_error").nullable();
            table.timestamps();

            table.unique(["project_id", "name"]);
        })
        .await?;

    // A project already connected keeps its webhook: it becomes the project's first repository.
    tx.query(
        "INSERT INTO repositories (project_id, name, host, url, branches, webhook_secret, last_push_at, created_at, updated_at)
         SELECT id,
                COALESCE(NULLIF(regexp_replace(COALESCE(repository_url, ''), '^.*/', ''), ''), key),
                CASE WHEN repository_url ILIKE '%gitlab%' THEN 'gitlab' ELSE 'github' END,
                COALESCE(repository_url, ''),
                '*',
                webhook_secret,
                last_push_at,
                now(),
                now()
         FROM projects
         WHERE webhook_secret IS NOT NULL",
    )
    .statement()
    .await?;

    tx.schema()
        .alter("commits", |table| {
            table.foreign_id("repository_id").nullable().constrained().cascade_on_delete();
            // The account whose email the commit was written with, when there is one.
            table.foreign_id("user_id").nullable().constrained().null_on_delete();
        })
        .await?;
    tx.query(
        "UPDATE commits SET repository_id = repositories.id
         FROM repositories WHERE repositories.project_id = commits.project_id",
    )
    .statement()
    .await?;
    tx.query("DELETE FROM commits WHERE repository_id IS NULL")
        .statement()
        .await?;
    tx.schema()
        .alter("commits", |table| {
            table.drop_unique(["project_id", "sha"]);
            table.drop_column("project_id");
            table.unique(["repository_id", "sha"]);
        })
        .await?;
    tx.query("ALTER TABLE commits ALTER COLUMN repository_id SET NOT NULL")
        .statement()
        .await?;

    tx.schema()
        .create("commit_files", |table| {
            table.id();
            table.foreign_id("commit_id").constrained().cascade_on_delete();
            table.text("path");
            // added, modified or removed
            table.string("change");
        })
        .await?;

    tx.schema()
        .alter("issue_commits", |table| {
            // Who linked the commit by hand; empty when its message mentions the issue.
            table.foreign_id("user_id").nullable().constrained().null_on_delete();
        })
        .await?;

    tx.schema()
        .alter("projects", |table| {
            table.drop_column(["webhook_secret", "last_push_at"]);
        })
        .await
}
