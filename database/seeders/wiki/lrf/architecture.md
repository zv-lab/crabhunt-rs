# Architecture

Laravel for Rust is built on [Axum](https://docs.rs/axum) and [Tokio](https://tokio.rs). Every request runs on the async runtime, so a handler waiting on the database never blocks the others, and a few threads serve many concurrent requests.

## One facade, many crates

Applications depend on a single crate, `laravel-rust`, and import from `laravel::…`. Behind it the framework is split into internal crates, so each part compiles on its own and features can be switched off in `Cargo.toml`.

| Crate | What lives there |
| --- | --- |
| `laravel-rust` | The facade every application depends on |
| `laravel-rust-core` | Errors, the context, the service container, configuration |
| `laravel-rust-http` | Requests, responses, routing, validation, sessions, views, authentication, file storage |
| `laravel-rust-database` | Connections, the query builder, models, pagination |
| `laravel-rust-queue` | Jobs, queue drivers, the worker, batches and chains |
| `laravel-rust-workflow` | Durable workflows |
| `laravel-rust-events` | Events and broadcasting |
| `laravel-rust-notifications` | Mail, notifications, SMS and Slack |
| `laravel-rust-cache` | The cache, atomic locks, rate limiting |
| `laravel-rust-schedule` | The scheduler and processes |
| `laravel-rust-console` | Commands, output, prompts, signals |
| `laravel-rust-client` | The HTTP client |
| `laravel-rust-redis` | Named connections, commands, pipelines, pub/sub |
| `laravel-rust-search` | Full-text search over models |
| `laravel-rust-feature` | Feature flags |

## Macros

Most of the expressive API comes from procedural macros, each re-exported by the facade:

- `laravel-rust-macros`: the container, configuration, console and `#[laravel::test]`
- `laravel-rust-http-macros`: requests, authentication and routing
- `laravel-rust-model-macros`: `#[model]` and relationships
- `laravel-rust-database-macros`: queries, migrations and seeders
- `laravel-rust-queue-macros`: jobs, events, notifications and workflows
- `laravel-rust-validation-macros`: the `Validate` derive
- `laravel-rust-macro-support`: syntax checks the macro crates share

Compile time matters to everyone who uses the framework. Changes that touch macro expansion should say how they affect build times; #31 and #7 are good examples.

## Where to go next

- [[request-lifecycle]] for the path a request takes
- [[contributing]] before you change any of the above
