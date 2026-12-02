use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("issues", |table| {
            table.id();
            table.foreign_id("project_id").constrained().cascade_on_delete();
            table.integer("number");
            table.string("title");
            table.text("description").nullable();
            table.string("category").default("bug");
            table.string("priority").default("normal");
            table.string("severity").default("minor");
            table.string("status").default("new");
            table.foreign_id("reporter_id").references("users").cascade_on_delete();
            table.foreign_id("assignee_id").nullable().references("users").null_on_delete();
            table.timestamps();

            table.unique(["project_id", "number"]);
            table.index(["project_id", "status"]);
        })
        .await
}
