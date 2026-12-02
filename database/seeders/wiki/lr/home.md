# Laravel Rust

`laravel/rust` is the application starter kit and the home of the `laravel` command. Running `laravel new` gives you a working app with Inertia, React, TypeScript, Tailwind and Vite Plus on top of the framework, which has its own wiki at [[/LRF/home|Laravel Rust Framework]].

## Pages

| Page | What's in it |
| --- | --- |
| [[getting-started]] | From an empty machine to a running app |
| [[directory-structure]] | What each file and folder in a new app is for |
| [[development-workflow]] | Day-to-day commands, checks and tips |
| [[deployment-checklist]] | Shipping the app to a server |
| [[windows-notes]] | Known rough edges on Windows |

## Quick start

```shell
laravel new example-app
cd example-app
laravel migrate
laravel dev
```

Then open `http://127.0.0.1:8000`.

## Being worked on

- LF line endings in checked-out files: #19
- Machine-local Cargo settings in `.cargo/config.local.toml`: #5
- Migrations as Rust files that editors resolve: #15
