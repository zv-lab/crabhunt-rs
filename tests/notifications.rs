use app::models::{Comment, Issue, Notification, NotificationKind, Project, ProjectMember, Role, Status, User};
use app::notifications::{Inbox, IssueUpdate, IssueUpdateEmail};
use laravel::model::create;
use laravel::notification;
use laravel::testing::prelude::*;

async fn member(project: &Project, role: Role) -> laravel::Result<User> {
    let user = User::factory().create().await?;
    create!(ProjectMember {
        project_id: project.id,
        user_id: user.id,
        role,
    })
    .await?;

    Ok(user)
}

fn kind_is(kind: NotificationKind) -> impl Fn(&notification::SentNotification<IssueUpdate>) -> bool {
    move |sent| sent.queued() && sent.notification().kind == kind
}

#[laravel::test]
async fn assigning_an_issue_notifies_the_assignee(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let manager = member(&project, Role::Manager).await?;
    let developer = member(&project, Role::Developer).await?;
    let notifications = notification::fake();

    app.post("/projects/CRAB/issues")
        .acting_as(&manager)
        .form([
            ("title", "Search ignores accents".to_string()),
            ("category", "bug".into()),
            ("priority", "normal".into()),
            ("severity", "minor".into()),
            ("assignee_id", developer.id.to_string()),
        ])
        .await
        .assert_redirect();

    notifications.assert_sent_to_where::<IssueUpdate>(&developer, kind_is(NotificationKind::Assigned));
    notifications.assert_not_sent_to::<IssueUpdate>(&manager);

    Ok(())
}

#[laravel::test]
async fn moving_an_issue_notifies_everyone_but_the_mover(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = member(&project, Role::Reporter).await?;
    let developer = member(&project, Role::Developer).await?;
    create!(Issue::factory() {
        project: &project,
        reporter_id: reporter.id,
        assignee_id: Some(developer.id),
        number: 1,
    })
    .await?;
    let notifications = notification::fake();

    app.post("/projects/CRAB/issues/1/status-changes")
        .acting_as(&developer)
        .form([("status", "in_progress")])
        .await
        .assert_redirect();

    notifications.assert_sent_to_where::<IssueUpdate>(&reporter, |sent| {
        sent.notification().kind == NotificationKind::Moved && sent.notification().status == Some(Status::InProgress)
    });
    notifications.assert_not_sent_to::<IssueUpdate>(&developer);

    Ok(())
}

#[laravel::test]
async fn comments_reach_the_conversation_but_not_former_members(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = member(&project, Role::Reporter).await?;
    let earlier = member(&project, Role::Developer).await?;
    let author = member(&project, Role::Developer).await?;
    let departed = User::factory().create().await?;
    let issue = create!(Issue::factory() { project: &project, reporter_id: reporter.id, number: 1 }).await?;
    for user in [&earlier, &departed, &author] {
        create!(Comment::factory() { issue: &issue, user_id: Some(user.id) }).await?;
    }
    let notifications = notification::fake();

    app.post("/projects/CRAB/issues/1/comments")
        .acting_as(&author)
        .form([("body", "Fixed by clearing the cache.")])
        .await
        .assert_redirect();

    notifications.assert_sent_to_where::<IssueUpdate>(&reporter, kind_is(NotificationKind::Commented));
    notifications.assert_sent_to::<IssueUpdate>(&earlier);
    notifications.assert_not_sent_to::<IssueUpdate>(&departed);
    notifications.assert_not_sent_to::<IssueUpdate>(&author);
    notifications.assert_sent_times::<IssueUpdate>(2);

    Ok(())
}

#[laravel::test]
async fn the_inbox_channel_stores_each_update(app: Application) -> laravel::Result<()> {
    let actor = User::factory().create().await?;
    let reader = User::factory().create().await?;
    let project = Project::factory().create().await?;
    let issue = create!(Issue::factory() { project: &project }).await?;

    notification::to(&reader)
        .send(IssueUpdate::new(&project, &issue, &actor, NotificationKind::Commented)?)
        .await?;

    app.assert_database_has(
        "notifications",
        json!({ "user_id": reader.id, "issue_id": issue.id, "actor_id": actor.id, "kind": "commented" }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn opening_a_notification_marks_it_read(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reader = member(&project, Role::Reporter).await?;
    let issue = create!(Issue::factory() { project: &project, number: 4 }).await?;
    let mine = create!(Notification::factory() { user: &reader, issue: &issue }).await?;
    create!(Notification::factory() { user: &reader, issue: &issue }).await?;
    let theirs = create!(Notification::factory() { issue: &issue }).await?;

    app.get("/notifications")
        .acting_as(&reader)
        .await
        .assert_inertia()
        .component("Notifications/Index")
        .has_count("notifications.data", 2)
        .equals("notifications.data.0.reference", "CRAB-4")
        .equals("auth.unread", 2);

    app.put(format!("/notifications/{}", mine.id))
        .acting_as(&reader)
        .await
        .assert_redirect_to("/projects/CRAB/issues/4");
    app.put(format!("/notifications/{}", theirs.id))
        .acting_as(&reader)
        .await
        .assert_status(403);

    app.get("/notifications")
        .acting_as(&reader)
        .await
        .assert_inertia()
        .equals("auth.unread", 1);

    app.get("/notifications?unread=true")
        .acting_as(&reader)
        .await
        .assert_inertia()
        .has_count("notifications.data", 1)
        .equals("total", 2)
        .equals("filters.unread", true);

    app.post("/notifications/read")
        .acting_as(&reader)
        .from("/notifications")
        .await
        .assert_redirect_to("/notifications");

    app.get("/notifications")
        .acting_as(&reader)
        .await
        .assert_inertia()
        .equals("auth.unread", 0);
    app.assert_database_has("notifications", json!({ "id": theirs.id, "read_at": null }))
        .await;

    Ok(())
}

#[laravel::test]
async fn picked_notifications_can_be_read_unread_or_deleted(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reader = member(&project, Role::Reporter).await?;
    let issue = create!(Issue::factory() { project: &project, number: 4 }).await?;
    let first = create!(Notification::factory() { user: &reader, issue: &issue }).await?;
    let second = create!(Notification::factory() { user: &reader, issue: &issue }).await?;
    let untouched = create!(Notification::factory() { user: &reader, issue: &issue }).await?;
    let theirs = create!(Notification::factory() { issue: &issue }).await?;
    let picked = |ids: &[i64]| ids.iter().map(|id| ("ids[]", id.to_string())).collect::<Vec<_>>();
    let unread = async || -> laravel::Result<u64> {
        Notification::query()
            .filter(Notification::user_id.eq(reader.id) & Notification::read_at.is_null())
            .count()
            .await
    };

    app.post("/notifications/read")
        .acting_as(&reader)
        .from("/notifications")
        .form(picked(&[first.id, second.id, theirs.id]))
        .await
        .assert_redirect_to("/notifications");
    assert_eq!(unread().await?, 1);
    app.assert_database_has("notifications", json!({ "id": theirs.id, "read_at": null }))
        .await;

    app.delete("/notifications/read")
        .acting_as(&reader)
        .from("/notifications")
        .form(picked(&[second.id]))
        .await
        .assert_redirect_to("/notifications");
    assert_eq!(unread().await?, 2);

    app.delete("/notifications")
        .acting_as(&reader)
        .from("/notifications")
        .form(picked(&[first.id, second.id, theirs.id]))
        .await
        .assert_redirect_to("/notifications");
    app.assert_database_missing("notifications", json!({ "id": first.id }))
        .await;
    app.assert_database_missing("notifications", json!({ "id": second.id }))
        .await;
    app.assert_database_has("notifications", json!({ "id": untouched.id }))
        .await;
    app.assert_database_has("notifications", json!({ "id": theirs.id }))
        .await;

    app.delete("/notifications")
        .acting_as(&reader)
        .from("/notifications")
        .await
        .assert_redirect_back_with_errors(&["ids"]);

    Ok(())
}

#[laravel::test]
async fn updates_also_arrive_by_email_until_turned_off(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = member(&project, Role::Reporter).await?;
    let developer = create!(User::factory() { name: "Rina" }).await?;
    create!(ProjectMember {
        project_id: project.id,
        user_id: developer.id,
        role: Role::Developer,
    })
    .await?;
    create!(Issue::factory() {
        project: &project,
        reporter_id: reporter.id,
        number: 3,
        title: "Avatars overlap",
    })
    .await?;
    let notifications = notification::fake();

    app.post("/projects/CRAB/issues/3/status-changes")
        .acting_as(&developer)
        .form([("status", "in_progress")])
        .await
        .assert_redirect();

    notifications.assert_sent_to_where::<IssueUpdate>(&reporter, |sent| {
        sent.message::<Inbox>().is_some()
            && sent
                .mail()
                .is_some_and(|email| email.subject() == "[CRAB-3] Rina moved this issue to In progress")
            && sent
                .mailable::<IssueUpdateEmail>()
                .is_some_and(|mail| mail.url.ends_with("/projects/CRAB/issues/3"))
    });

    app.put("/notification-settings")
        .acting_as(&reporter)
        .from("/notifications")
        .form([("email_notifications", "false")])
        .await
        .assert_redirect_to("/notifications");
    app.assert_database_has("users", json!({ "id": reporter.id, "email_notifications": false }))
        .await;

    let notifications = notification::fake();
    app.post("/projects/CRAB/issues/3/status-changes")
        .acting_as(&developer)
        .form([("status", "resolved")])
        .await
        .assert_redirect();

    notifications.assert_sent_to_where::<IssueUpdate>(&reporter, |sent| {
        sent.message::<Inbox>().is_some() && sent.mail().is_none()
    });

    Ok(())
}

#[laravel::test]
async fn emails_follow_the_language_the_recipient_picked(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = member(&project, Role::Reporter).await?;
    let developer = create!(User::factory() { name: "Rina" }).await?;
    create!(ProjectMember {
        project_id: project.id,
        user_id: developer.id,
        role: Role::Developer,
    })
    .await?;
    create!(Issue::factory() { project: &project, reporter_id: reporter.id, number: 3 }).await?;

    app.put("/locale")
        .acting_as(&reporter)
        .from("/")
        .form([("locale", "id")])
        .await
        .assert_redirect_to("/");
    app.assert_database_has("users", json!({ "id": reporter.id, "locale": "id" }))
        .await;

    let notifications = notification::fake();
    app.post("/projects/CRAB/issues/3/status-changes")
        .acting_as(&developer)
        .form([("status", "in_progress")])
        .await
        .assert_redirect();

    notifications.assert_sent_to_where::<IssueUpdate>(&reporter, |sent| {
        sent.mailable::<IssueUpdateEmail>().is_some_and(|mail| {
            mail.summary == "Rina memindahkan issue ini ke Dikerjakan" && mail.button == "Buka CRAB-3"
        })
    });

    Ok(())
}

#[laravel::test]
async fn mentions_reach_the_members_named_and_only_once(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = create!(User::factory() { name: "Rita" }).await?;
    let dani = create!(User::factory() { name: "Dani Lee" }).await?;
    let ann = create!(User::factory() { name: "Ann" }).await?;
    let author = create!(User::factory() { name: "Alex" }).await?;
    for (user, role) in [
        (&reporter, Role::Reporter),
        (&dani, Role::Developer),
        (&ann, Role::Viewer),
        (&author, Role::Developer),
    ] {
        create!(ProjectMember {
            project_id: project.id,
            user_id: user.id,
            role,
        })
        .await?;
    }
    let outsider = create!(User::factory() { name: "Omar" }).await?;
    create!(Issue::factory() { project: &project, reporter_id: reporter.id, number: 1 }).await?;

    let notifications = notification::fake();
    app.post("/projects/CRAB/issues/1/comments")
        .acting_as(&author)
        .form([(
            "body",
            "@Dani Lee and @ann, please look. cc @Omar @Alex, logs at x@ann.dev",
        )])
        .await
        .assert_redirect();

    notifications.assert_sent_to_where::<IssueUpdate>(&dani, kind_is(NotificationKind::Mentioned));
    notifications.assert_sent_to_where::<IssueUpdate>(&ann, kind_is(NotificationKind::Mentioned));
    notifications.assert_sent_to_where::<IssueUpdate>(&reporter, kind_is(NotificationKind::Commented));
    notifications.assert_not_sent_to::<IssueUpdate>(&outsider);
    notifications.assert_not_sent_to::<IssueUpdate>(&author);
    notifications.assert_sent_times::<IssueUpdate>(3);

    // Editing the comment tells only the people it newly names.
    let comment = Comment::first_where(Comment::user_id.eq(author.id))
        .await?
        .expect("the comment was posted");
    let notifications = notification::fake();
    app.put(format!("/projects/CRAB/issues/1/comments/{}", comment.id))
        .acting_as(&author)
        .form([("body", "@Dani Lee and @Ann, please look. Also @Rita.")])
        .await
        .assert_redirect();

    notifications.assert_sent_to_where::<IssueUpdate>(&reporter, kind_is(NotificationKind::Mentioned));
    notifications.assert_sent_times::<IssueUpdate>(1);

    Ok(())
}

#[laravel::test]
async fn mentions_in_a_new_issue_reach_the_members_named(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reporter = member(&project, Role::Reporter).await?;
    let dani = create!(User::factory() { name: "Dani Lee" }).await?;
    create!(ProjectMember {
        project_id: project.id,
        user_id: dani.id,
        role: Role::Developer,
    })
    .await?;

    let notifications = notification::fake();
    app.post("/projects/CRAB/issues")
        .acting_as(&reporter)
        .form([
            ("title", "Crash on save"),
            ("description", "Seen by @Dani Lee yesterday."),
            ("category", "bug"),
            ("priority", "high"),
            ("severity", "major"),
            ("assignee_id", ""),
        ])
        .await
        .assert_redirect();

    notifications.assert_sent_to_where::<IssueUpdate>(&dani, kind_is(NotificationKind::Mentioned));
    notifications.assert_sent_times::<IssueUpdate>(1);

    Ok(())
}

#[laravel::test]
async fn replies_and_mentions_quote_their_comment_and_open_at_it(app: Application) -> laravel::Result<()> {
    let project = create!(Project::factory() { key: "CRAB" }).await?;
    let reader = member(&project, Role::Developer).await?;
    let issue = create!(Issue::factory() { project: &project, number: 7 }).await?;
    let comment = create!(Comment::factory() {
        issue: &issue,
        body: "**Heads up** @Rita: the `build` fails\n\non Windows.",
    })
    .await?;
    create!(Notification::factory() { user: &reader, issue: &issue, kind: NotificationKind::Commented }).await?;
    let mention = create!(Notification::factory() {
        user: &reader,
        issue: &issue,
        kind: NotificationKind::Mentioned,
        comment_id: Some(comment.id),
    })
    .await?;

    app.get("/notifications")
        .acting_as(&reader)
        .await
        .assert_inertia()
        .equals("mentions", 1)
        .equals(
            "notifications.data.0.excerpt",
            "Heads up @Rita: the build fails on Windows.",
        )
        .equals("notifications.data.1.excerpt", json!(null));

    app.get("/notifications?mentions=true")
        .acting_as(&reader)
        .await
        .assert_inertia()
        .has_count("notifications.data", 1)
        .equals("notifications.data.0.kind", "mentioned")
        .equals("filters.mentions", true);

    app.put(format!("/notifications/{}", mention.id))
        .acting_as(&reader)
        .await
        .assert_redirect_to(format!("/projects/CRAB/issues/7#comment-{}", comment.id));

    Ok(())
}
