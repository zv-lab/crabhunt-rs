# Windows notes

Laravel for Rust runs on Windows. These are the rough edges people have reported, with workarounds while fixes land.

## The wrong `laravel` command runs

Laravel Herd and the Composer-based installer also provide a `laravel` command. Check with:

```powershell
Get-Command laravel -All
```

Move `%USERPROFILE%\.laravel\bin` above the others in your user `Path`, open a new terminal and confirm `laravel --version` starts with `Laravel CLI`.

## Known issues

| Problem | Issue | Status |
| --- | --- | --- |
| "The application has no binary" when starting | #9, #12 | Open |
| `laravel dev` can't replace the executable while the queue worker runs | #17 | Open |
| The install command is flagged by antivirus or ad blockers | #11 | Open |
| Files checked out with CRLF line endings | #19 | Pull request open |

## Tips

- Configure Git to keep LF endings in the project: `git config core.autocrlf false`.
- If a rebuild fails with "Access is denied", stop the process still running the old binary, then run `laravel dev` again.

Framework-side Windows fixes are tracked in the [[/LRF/contributing|framework wiki]].
