# Open themes

The open issues grouped by area, so related work is easy to find. Update this page during the [[triage]] pass.

## Authentication and security

- Argon2id hashing (#20) and making it the default (#13)
- WebAuthn passkeys (#6)
- Composable request guards such as bearer tokens (#15)

## Database and models

- Compiling the database feature without a driver (#7)
- Migrations as files that rust-analyzer resolves (#14)
- A programmatic migration API (#16, #27)
- Eager loading `latest_of_many` efficiently (#30)
- Relation cycles and compile times (#31)
- Time zones on PostgreSQL timestamps (#32)
- Global scopes, still a question (#12)

## Queues, workflows and scheduling

- Spreading database queue workers across jobs (#3)
- Errors on `JobProcessed` (#5)
- Dispatching from a Laravel PHP application to a Rust worker (#8)
- Listing workflows (#11)
- Time zones for scheduled tasks (#22)

## Frontend and broadcasting

- Optional Leptos support (#4)
- Tracing through Inertia SSR (#18)
- A Mercure broadcast driver (#26)

## Platform

- MCP servers (#1)
- Custom storage drivers (#2)
- Windows paths and tests (#10)
- Moving to a free port (#19)
- A standalone single binary (#28)
- SMTP for self-hosted apps (#21)
- Locale-aware formatting (#23)
