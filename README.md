# CrabHunt

[![CI](https://github.com/zv-lab/crabhunt-rs/actions/workflows/ci.yml/badge.svg)](https://github.com/zv-lab/crabhunt-rs/actions/workflows/ci.yml)
[![Laravel Rust](https://img.shields.io/badge/laravel%2Frust-0.1-FF2D20?logo=laravel&logoColor=white)](https://github.com/laravel/rust)
[![lavacrab-pluginkit](https://img.shields.io/github/actions/workflow/status/zv-lab/lavacrab-pluginkit/ci.yml?branch=main&label=lavacrab-pluginkit&logo=github)](https://github.com/zv-lab/lavacrab-pluginkit/actions/workflows/ci.yml)
[![lavacrab-setupkit](https://img.shields.io/github/actions/workflow/status/zv-lab/lavacrab-setupkit/ci.yml?branch=main&label=lavacrab-setupkit&logo=github)](https://github.com/zv-lab/lavacrab-setupkit/actions/workflows/ci.yml)

An issue tracker built with [Laravel Rust](https://github.com/laravel/rust), with an Inertia, React and Tailwind frontend. It is set up through [LavaCrab SetupKit](https://github.com/zv-lab/lavacrab-setupkit) and extended with [LavaCrab PluginKit](https://github.com/zv-lab/lavacrab-pluginkit).

## Requirements

- Rust 1.99+
- Node.js 22.18+ (or 24.11+)
- Docker (for the local Postgres 18 database)
- [just](https://just.systems) (optional, for the recipes below)

## Getting started

CrabHunt uses PluginKit and SetupKit from sibling directories, so clone all three side by side:

```sh
git clone https://github.com/zv-lab/crabhunt-rs
git clone https://github.com/zv-lab/lavacrab-pluginkit
git clone https://github.com/zv-lab/lavacrab-setupkit
```

Then, in `crabhunt-rs`:

```sh
cp .env.example .env          # skip if .env already exists
npm install
docker compose up -d          # Postgres 18 on 127.0.0.1:5441 (db: crabhunt, user: postgres, password: password)
cargo run -- key:generate     # only when APP_KEY is empty
cargo run -- migrate
npm run dev                   # server, queue worker, and Vite: http://localhost:8010
```

## Demo data

The setup wizard can add two demo projects built from public issues on [laravel/rust-framework](https://github.com/laravel/rust-framework) and [laravel/rust](https://github.com/laravel/rust). Their authors get `example.com` addresses and no password, so nobody can sign in as them or be emailed. Add them later with `cargo run -- db:seed demo`; the snapshot is [`database/seeders/demo.json`](database/seeders/demo.json).

## Plugins

Administrators manage plugins in **Manage → Plugins**, powered by PluginKit. There are two kinds:

- **Built in**: Rust code in [`src/plugins`](src/plugins), such as [Announcements](src/plugins/announcements.rs), scheduled banners for the whole site or one project, and [Source Control](src/plugins/source_control.rs), which keeps each project's repository commits and links them to the issues they mention.
- **Uploaded**: sandboxed WebAssembly components, added without a deploy. They receive the `issue.created`, `issue.moved` and `issue.commented` events through the queue, and may call `issues.comment` ([`src/plugins/wasm.rs`](src/plugins/wasm.rs)).

[`plugins/welcome`](plugins/welcome) is an example uploaded plugin that thanks people for reporting an issue and again when it's resolved.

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
