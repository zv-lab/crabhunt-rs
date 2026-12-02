# Request lifecycle

A short tour of what happens between starting the binary and sending a response. It helps when deciding where a fix belongs.

## Starting up

An application describes itself in `src/app.rs`: `configure()` calls `Application::configure()` and collects providers, routes and middleware. `src/main.rs` calls `run()` on that builder, and tests build the same application through `app::testing::create`.

The application is put together in four steps:

1. **Configuration.** Environment variables and `.env` are read, providers set defaults, then the app's config files run and override them.
2. **Providers register** their services, routes, middleware and commands.
3. **The application registers** its own services, listeners and commands, then the `with_*` callbacks in `src/app.rs` run.
4. **Checks.** Invalid environment values, conflicting routes or a schedule naming a missing command stop the application before it serves anything.

Then every provider's `boot` runs once. Services are built lazily, the first time something asks for them, and shared afterwards.

## Handling a request

1. The HTTP kernel receives the request, strips forwarded headers unless they come from a trusted proxy, and assigns a request ID and a context.
2. Global middleware runs, then the router picks the route.
3. Route middleware runs, the handler's arguments are extracted and validated, and the handler runs.
4. The response travels back through the middleware and out to the client.

With no arguments `run` serves on `127.0.0.1:8000`. Given a command name, such as `route:list`, it runs that command with the same configuration and services.

## Related issues

- Request ID headers on responses: #29
- Tracing across Inertia SSR: #18
- Choosing a free port when 8000 is taken: #19
