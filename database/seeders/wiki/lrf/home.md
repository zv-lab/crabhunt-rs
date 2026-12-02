# Laravel Rust Framework

This wiki is the team's notebook for `laravel/rust-framework`, the core of Laravel for Rust: routing, validation, the ORM, queues, workflows, broadcasting and the rest of what an application gets from `laravel-rust`. Applications are started from the starter kit, which has its own wiki at [[/LR/home|Laravel Rust]].

> Laravel for Rust is in beta. Until 1.0, a minor release may change public APIs, so every change here is weighed against the [[releases|upgrade policy]].

## Start here

| If you want to… | Read |
| --- | --- |
| Understand how the code is organised | [[architecture]] |
| Follow a request from socket to response | [[request-lifecycle]] |
| Send your first pull request | [[contributing]] |
| Help sort incoming issues | [[triage]] |
| See what is being worked on | [[open-themes]] |
| Know what a release may change | [[releases]] |

## Ground rules

1. **Docs ship with code.** A change to behaviour updates the matching page in `docs/` in the same pull request.
2. **Tests prove it.** New behaviour comes with a test that fails without it.
3. **Small and reviewable.** One idea per pull request; split refactors from features.
4. **Apps depend on `laravel-rust` only.** Internal crates may move things around, the facade crate keeps the public paths.

## Currently in review

- Argon2id password hashing: #20, with the default discussed in #13
- Passkeys through WebAuthn: #6
- Listing durable workflows: #11
- Scheduled tasks in a chosen time zone: #22

See [[open-themes]] for the full picture.
