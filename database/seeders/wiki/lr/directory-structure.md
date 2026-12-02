# Directory structure

A new application keeps its Rust code in `src/`, its frontend in `resources/`, and everything it writes at runtime in `storage/`.

## The files you open most

| Path | Purpose |
| --- | --- |
| `src/app.rs` | Configures the app: migrations, providers, auth, routes, middleware |
| `src/main.rs` | Serves the app, or runs a command when given one |
| `src/testing.rs` | Builds the same app for tests, with a fresh database for each |
| `src/lib.rs` | Declares the app's modules |
| `src/routes/` | Route definitions |
| `src/models/` | Models, with their factories and policies |
| `src/config/` | Typed configuration |
| `database/migrations/` | Migrations, written as Rust files |
| `resources/js/` | Inertia pages and React components |
| `resources/views/` | The root view every page renders in |
| `tests/` | Feature tests using `#[laravel::test]` |

## Good to know

- The library is always named `app`, whatever the project is called, so imports start with `app::`.
- `storage/` belongs to one machine. In production, keep uploads on object storage instead.
- When a module grows, group it by domain rather than adding new top-level folders.

Next: [[development-workflow]].
