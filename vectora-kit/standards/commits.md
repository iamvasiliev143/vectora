# Standard: Commits

## Scope

Commit messages in every repository using this framework.

## Rules

1. Conventional Commits: `<type>(<scope>)!: <summary>` — types `feat`, `fix`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
2. Summary in imperative mood, ≤ 72 characters, no trailing period.
3. Breaking changes use `!` and a `BREAKING CHANGE:` footer with migration notes.
4. One logical change per commit; refactoring and behaviour changes in separate commits.
5. No secrets, personal data or generated noise in commits.
6. Commit messages are written as the developer's own; no tool-attribution trailers or footers.

Reference: https://www.conventionalcommits.org/

## Checks

- [ ] Messages parse as Conventional Commits.
- [ ] Breaking changes are flagged.
