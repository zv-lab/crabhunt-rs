set windows-shell := ["pwsh", "-NoLogo", "-NoProfile", "-Command"]
set dotenv-load := false

# List available recipes
default:
    @just --list --unsorted

# Start Postgres, migrate, then run the server, queue worker, and Vite together
dev: up migrate
    npm run dev

# Serve the app on http://localhost:8010
serve:
    cargo run -- serve

# Run the Vite dev server only
vite:
    npm run dev:vite

# Run the queue worker
queue:
    cargo run -- queue:work

# Run the scheduler every minute
schedule:
    cargo run -- schedule:work

# Run any app command, e.g. `just run route:list`
run *args:
    cargo run -- {{ args }}

# Install frontend dependencies
install:
    npm install

# --- Database ---

# Start the Postgres container and wait until it is healthy
up:
    docker compose up -d --wait

# Stop the Postgres container
down:
    docker compose down

# Stop Postgres and delete its data volume
db-reset:
    docker compose down -v

# Open psql inside the Postgres container
psql:
    docker compose exec db psql -U postgres -d crabhunt

# Tail the Postgres logs
db-logs:
    docker compose logs -f db

# Run pending migrations
migrate:
    cargo run -- migrate

# Drop all tables and re-run every migration (pass --seed to seed)
fresh *args:
    cargo run -- migrate:fresh {{ args }}

# Show migration status
migrate-status:
    cargo run -- migrate:status

# Seed the database
seed:
    cargo run -- db:seed

# Create a migration, e.g. `just migration create_issues_table --create issues`
migration name *args:
    cargo run -- make:migration {{ name }} {{ args }}

# --- Quality ---

# Run tests, optionally filtered, e.g. `just test issues`
test *filter: up
    cargo test --workspace {{ filter }}

# Format Rust and frontend code
fmt:
    cargo fmt
    npm run check:fix

# Lint Rust and frontend code
lint:
    cargo clippy --workspace --all-targets -- -D warnings
    npm run check

# Run the same checks as CI
check: up
    cargo fmt --check
    cargo clippy --workspace --all-targets -- -D warnings
    cargo test --workspace
    npm run types:check
    npm run check
    npm run build

# List registered routes
routes:
    cargo run -- route:list

# Build frontend assets and a release binary
build:
    npm run build
    cargo build --release
