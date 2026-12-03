# CrabHunt

[![CI](https://github.com/zv-lab/crabhunt-rs/actions/workflows/ci.yml/badge.svg)](https://github.com/zv-lab/crabhunt-rs/actions/workflows/ci.yml)
[![Laravel Rust](https://img.shields.io/badge/laravel%2Frust-0.1-FF2D20?logo=laravel&logoColor=white)](https://github.com/laravel/rust)
[![lavacrab-pluginkit](https://img.shields.io/github/actions/workflow/status/zv-lab/lavacrab-pluginkit/ci.yml?branch=main&label=lavacrab-pluginkit&logo=github)](https://github.com/zv-lab/lavacrab-pluginkit/actions/workflows/ci.yml)
[![lavacrab-setupkit](https://img.shields.io/github/actions/workflow/status/zv-lab/lavacrab-setupkit/ci.yml?branch=main&label=lavacrab-setupkit&logo=github)](https://github.com/zv-lab/lavacrab-setupkit/actions/workflows/ci.yml)

An issue tracker built with [Laravel Rust](https://github.com/laravel/rust), with an Inertia, React and Tailwind frontend. It is set up through [LavaCrab SetupKit](https://github.com/zv-lab/lavacrab-setupkit) and extended with [LavaCrab PluginKit](https://github.com/zv-lab/lavacrab-pluginkit).

## Screenshots

A fresh copy opens the setup wizard, which connects the database and creates the first account in the browser:

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/setup-token.webp" alt="Setup wizard asking for the setup token"><br>
      <sub><b>1. Setup token</b>: proves you run the server; it prints the token to its log.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/setup-requirements.webp" alt="Requirements checks"><br>
      <sub><b>2. Requirements</b>: checks that .env and storage can be written, and generates APP_KEY.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/setup-database.webp" alt="Database connection form"><br>
      <sub><b>3. Database</b>: tests the PostgreSQL connection and writes it to .env.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/setup-tables.webp" alt="Migrations step"><br>
      <sub><b>4. Tables</b>: creates the tables without leaving the browser.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/setup-site.webp" alt="Site name and default language"><br>
      <sub><b>5. Site</b>: names the site and picks the language visitors see first.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/setup-account.webp" alt="First account form"><br>
      <sub><b>6. Your account</b>: creates the first administrator.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/setup-demo.webp" alt="Demo data option"><br>
      <sub><b>7. Demo data</b>: optionally adds two projects built from public Laravel for Rust issues.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/setup-finish.webp" alt="Setup finished"><br>
      <sub><b>Done</b>: the wizard closes for good and signs you in.</sub>
    </td>
  </tr>
</table>

Then CrabHunt itself, here with the demo projects:

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-dashboard.webp" alt="Dashboard"><br>
      <sub><b>Dashboard</b>: your open issues, most urgent first.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-projects.webp" alt="Project list"><br>
      <sub><b>Projects</b>: every project with its progress and team.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-issues.webp" alt="Issue list of a project"><br>
      <sub><b>Issues</b>: filter by status or assignee, and search by title or key.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-board.webp" alt="Kanban board"><br>
      <sub><b>Board</b>: drag a card to move the issue along.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-issue.webp" alt="Issue page"><br>
      <sub><b>Issue</b>: status, details and the full activity timeline.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-wiki.webp" alt="Project wiki page"><br>
      <sub><b>Wiki</b>: Markdown pages with history, search and attachments.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-code.webp" alt="Repository commits"><br>
      <sub><b>Code</b>: commits from GitHub, GitLab, Gitea or Forgejo, linked to the issues they mention.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-overview.webp" alt="Administration overview"><br>
      <sub><b>Manage</b>: accounts, projects and issues across the whole site.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-plugins.webp" alt="Plugin manager"><br>
      <sub><b>Plugins</b>: built-in plugins and sandboxed WebAssembly uploads.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-indonesian.webp" alt="Board in Indonesian"><br>
      <sub><b>Bahasa Indonesia</b>: the app and the setup wizard also speak Indonesian.</sub>
    </td>
  </tr>
</table>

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
