# Development workflow

## Running the app

`laravel dev` runs three processes together:

| Process | Restarts when |
| --- | --- |
| Web server | `src/`, `Cargo.toml`, `Cargo.lock` or `.env` change |
| Queue worker | The same files change |
| Vite | Never; frontend edits hot-reload |

To run one on its own:

```shell
npm run dev:server
npm run dev:queue
npm run dev:vite
```

App commands run through the CLI from anywhere in the project, such as `laravel route:list`. Without the CLI, use `cargo run -- route:list`.

## Before you push

```shell
cargo test
cargo fmt
cargo clippy --all-targets
npm run types:check
npm run check
```

Filter tests while iterating with `cargo test posts`, and let `npm run check:fix` fix formatting and lint issues it can.

## Keeping builds fast

Cargo compiles every dependency from source, so `target/` grows quickly across projects and branches. The starter kit ships with defaults that keep development builds smaller; clean old artifacts now and then if disk space runs low.

## Working with AI agents

New apps include agent instructions and skills that point to version-matched framework docs. Ask the agent to read those docs instead of guessing from Laravel PHP.
