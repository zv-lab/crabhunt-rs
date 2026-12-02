# Deployment checklist

The application compiles to one binary with its migrations built in. Work through this list for every new environment.

## Build

- [ ] `cargo build --release`
- [ ] `npm run build`, or `npm run build:ssr` when using server-side rendering

## Copy to the server

- [ ] The binary from `target/release/`
- [ ] `public/`, which includes `public/build/`
- [ ] `resources/views/`
- [ ] `storage/`, writable by the app
- [ ] `bootstrap/ssr/` when using SSR

Start the binary from the folder that holds these, or set `APP_BASE_PATH`.

## Configure

| Variable | Value |
| --- | --- |
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false`, always |
| `APP_KEY` | A key for this environment only |
| `APP_URL` | The public address |
| `DATABASE_URL` | The production database |

## Run

- [ ] Run the migrations on deploy
- [ ] Keep the server, at least one queue worker and the scheduler running under a process manager
- [ ] Point the load balancer's health check at the app

## After the first deploy

- [ ] Uploads go to object storage, not the local disk
- [ ] Logs reach somewhere you will read them
