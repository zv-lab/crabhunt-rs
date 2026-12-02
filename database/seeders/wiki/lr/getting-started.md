# Getting started

From an empty machine to a running application in about ten minutes.

## 1. Install the tools

| Tool | Why | Get it |
| --- | --- | --- |
| Rust 1.99+ | Compiles the backend | [rustup.rs](https://rustup.rs) |
| Node.js LTS | Builds the frontend | [nodejs.org](https://nodejs.org/en/download) |
| Git | Downloads the starter kit | [git-scm.com](https://git-scm.com/downloads) |
| PostgreSQL | The default database | Any local server works |

Already have Rust? Run `rustup update` for the latest stable release.

## 2. Install the Laravel CLI

macOS and Linux:

```shell
curl -fsSL https://laravel.com/install.sh | sh
```

On Windows, use the PowerShell installer from the installation guide. Open a new terminal afterwards and check that `laravel --version` starts with `Laravel CLI`. If it doesn't, another `laravel` command is earlier on your `PATH`; see [[windows-notes]].

## 3. Create the application

```shell
laravel new example-app
cd example-app
```

The CLI downloads the starter kit, writes `.env` with a fresh `APP_KEY`, installs frontend packages and compiles once, so the first command starts quickly. Keep `.env` out of source control: it holds your secrets.

## 4. Create the tables

```shell
laravel migrate
```

The default `.env` points at a local PostgreSQL database called `laravel`. If it doesn't exist yet, `migrate` offers to create it. SQLite and MySQL work too: swap the `database-postgres` feature in `Cargo.toml` and update `DATABASE_URL`.

## 5. Run it

```shell
laravel dev
```

This starts the server, a queue worker and Vite together. Continue with [[development-workflow]].
