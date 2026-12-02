# CrabHunt

Issue tracker built with [Laravel for Rust](https://laravel.com/rust/docs), with an Inertia + React + TypeScript + Tailwind frontend.

## Requirements

- Rust 1.99+
- Node.js 22.18+ (or 24.11+)
- Docker (for the local Postgres 18 database)
- [just](https://just.systems) (optional, for the recipes below)

## Getting started

```sh
cp .env.example .env          # skip if .env already exists
npm install
docker compose up -d          # Postgres 18 on 127.0.0.1:5441 (db: crabhunt, user: postgres, password: password)
cargo run -- key:generate     # only when APP_KEY is empty
cargo run -- migrate
npm run dev                   # server, queue worker, and Vite: http://localhost:8010
```

## Demo data

The setup wizard's last step offers two demo projects built from public issues and pull requests on [laravel/rust-framework](https://github.com/laravel/rust-framework) and [laravel/rust](https://github.com/laravel/rust), each linking back to GitHub. The people who opened them appear under the names they use on GitHub, with `example.com` addresses and no password, so nobody can sign in as them and no email reaches them. Add the same projects later with `cargo run -- db:seed demo`; `just fresh --seed` includes them, managed by the test user. The snapshot lives in [`database/seeders/demo.json`](database/seeders/demo.json).

## Plugins

Administrators install, configure and turn plugins on and off in **Manage → Plugins**. The plugin engine is [LavaCrab PluginKit](../lavacrab-pluginkit/README.md), which runs two kinds:

- **Built in**: Rust types compiled into CrabHunt, in [`src/plugins`](src/plugins). [Announcements](src/plugins/announcements.rs) puts a scheduled banner on every page.
- **Uploaded**: WebAssembly components added from the page without a deploy. Each call runs in a sandbox that reaches only the permissions the administrator approved when installing it. CrabHunt offers them the `issue.created`, `issue.moved` and `issue.commented` events and the `issues.comment` action, declared in [`src/plugins/wasm.rs`](src/plugins/wasm.rs); events reach them through the queue.

[`plugins/welcome`](plugins/welcome) is a complete uploaded plugin, written with the Rust SDK: it thanks people when they report an issue and again when it's resolved.

## Development

Run `just` to list every recipe. The common ones:

| Task | Command |
| --- | --- |
| Start DB, migrate, and run everything | `just dev` |
| Start / stop Postgres | `just up` / `just down` |
| Open psql | `just psql` |
| Migrate / fresh / status | `just migrate` / `just fresh --seed` / `just migrate-status` |
| New migration | `just migration create_issues_table --create issues` |
| Run tests | `just test [filter]` |
| Lint / format (Rust and frontend) | `just lint` / `just fmt` |
| CI checks | `just check` |
| Any app command | `just run <command>` |
