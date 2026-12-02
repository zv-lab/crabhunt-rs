# Releases and upgrades

## Versioning before 1.0

Laravel for Rust follows Cargo's rules for `0.x` versions:

| Release | Example | What it may do |
| --- | --- | --- |
| Patch | 0.1.3 → 0.1.4 | Fixes only. Never requires changes to an application. |
| Minor | 0.1 → 0.2 | May change the public API. Cargo treats it as incompatible. |

An application that requires `laravel-rust = "0.1"` keeps receiving 0.1 patches and stays there until someone changes the requirement on purpose.

## The upgrade guide

Every minor release has a section in `UPGRADE.md` listing what an application must change, each with how likely it is to matter. A pull request that breaks an API adds its entry there.

## Release checklist

- [ ] All pull requests for the milestone are merged
- [ ] `UPGRADE.md` covers every breaking change
- [ ] The docs in `docs/` match the release
- [ ] The starter kit builds against the new version ([[/LR/home|Laravel Rust]])
- [ ] Release notes link the most important pull requests
