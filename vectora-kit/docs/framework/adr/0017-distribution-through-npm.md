# 0017. Vectora Kit is distributed as the `@vectora-os/kit` npm package

Status: accepted
Date: 2026-12-05
Deciders: repository owner (decided on 2026-12-05); council: not convened — the owner decided without one
Refines: [0008](0008-installer-and-project-config.md)
Refined by: [0018](0018-npm-trusted-publishing.md)

## Context

The installer runs without being installed globally: `npx` fetches it and runs `bin/vectora-kit.mjs` ([ADR 0008](0008-installer-and-project-config.md)). Fetching it straight from the GitHub repository (`npx vectora-os/kit init`) fails on npm 12 and newer, which by default refuses packages from git (`allow-git` is `none`; the error is `EALLOWGIT`). It also needs `git` on the machine and clones the repository on every run.

## Options

1. **Keep installing from GitHub, with `npx --allow-git=all vectora-os/kit init`.** No registry, but every user must turn off an npm safety default, and the command fails without it.
2. **Publish to the npm registry without a scope, as `vectora-kit`.** `npx vectora-kit init` works with every package manager's defaults, versions are immutable and resolvable, and the package holds only the files the installer needs. But the name sits next to an unrelated `vectora` package for coding agents, and further packages would have no common namespace.
3. **Publish under the `@vectora-os` scope, as `@vectora-os/kit`.** The same advantages; the scope matches the GitHub organization, keeps future packages together and cannot be confused with unrelated `vectora*` packages. The command is a little longer, and the scope needs an npm organization.

## Decision

Option 3.

- The package is `@vectora-os/kit` on the public npm registry, owned by the npm organization `vectora-os`; the command it installs is still `vectora-kit`. Its contents are the `files` list in `package.json`: what the installer copies, the installer itself and the tooling; tests, examples and the CI of this repository are not published.
- Install and update: `npx @vectora-os/kit init | update | status`, or `pnpm dlx`, `yarn dlx`, `bunx` with the same name ([installation](../../installation.md)).
- A version is published from the commit of its release tag, after the release is merged and its checks pass. Before publishing, `npm pack --dry-run` shows the contents, and `prepublishOnly` runs `npm run check`.
- The repository owner publishes with `npm publish` from an npm account with two-factor authentication. Agents do not publish to a package registry ([autonomy levels](../../../../policies/autonomy-levels.md#release-on-instruction)).
- Installing from GitHub stays possible for unreleased commits: `npx --allow-git=all github:vectora-os/kit#<ref> init`.

## Consequences

- One command works for every user, without git and without changing npm settings.
- A published version cannot be republished or reused, even after it is unpublished: a release is checked before it is published, and a fix after publishing is a new version.
- npm is a new external service for the framework: the `vectora-os` organization and the publishing account belong to the owner, and losing them means losing the name.
- Publishing from CI with provenance (trusted publishing) would remove the manual step and the personal token; it is a separate decision.
