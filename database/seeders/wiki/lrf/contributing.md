# Contributing

Thanks for helping. This page is the checklist we use ourselves.

## Before you start

- Search existing issues and pull requests first; a lot of ideas are already in flight (see [[open-themes]]).
- For anything bigger than a bug fix, open an issue describing the problem before writing code.
- Pull requests target the `0.x` branch.

## Local setup

You need Rust 1.99 or later and Git. Then:

```shell
git clone https://github.com/laravel/rust-framework.git
cd rust-framework
cargo test
```

## Before opening the pull request

- [ ] `cargo fmt` leaves nothing to change
- [ ] `cargo clippy --all-targets` is clean
- [ ] `cargo test` passes, including a new test for the change
- [ ] The matching page in `docs/` is updated
- [ ] Breaking changes are noted for the [[releases|upgrade guide]]

## Writing the pull request

Explain the problem first, then the change. Link the issue it closes. If it changes compile times or public APIs, say so in the description so reviewers know where to look.

## Platform notes

Windows contributors: path separators and line endings have bitten us before (#10). Run the tests on Windows if your change touches files, processes or paths.
