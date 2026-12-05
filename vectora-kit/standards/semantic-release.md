# Standard: Semantic release

## Scope

Automated versioning, changelogs and tags from commit history.

## Rules

1. The next version is computed from Conventional Commits since the last tag (`fix` → patch, `feat` → minor, `!`/`BREAKING CHANGE` → major).
2. Changelogs are generated from commits and edited for readers into release notes.
3. The release pipeline creates the tag and release draft; after the Release Council decision a human publishes it, or an agent on the release owner's explicit instruction ([release on instruction](../../policies/autonomy-levels.md#release-on-instruction)).
4. Pre-releases use SemVer pre-release identifiers (`-rc.1`).
5. Adopting a specific tool (e.g., semantic-release, release-please, changesets) requires an ADR.

## Checks

- [ ] Computed version matches the change set.
- [ ] Release notes reviewed by a human before publishing.
