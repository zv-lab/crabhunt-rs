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
