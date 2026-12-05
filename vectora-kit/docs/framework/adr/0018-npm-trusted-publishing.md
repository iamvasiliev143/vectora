# 0018. npm releases are staged from GitHub Actions and approved by the owner

Status: accepted
Date: 2026-12-05
Deciders: repository owner (decided on 2026-12-05); council: not convened — the owner decided without one
Refines: [0017](0017-distribution-through-npm.md)

## Context

[ADR 0017](0017-distribution-through-npm.md) distributes Vectora Kit as `@vectora-os/kit` and has the owner run `npm publish` by hand. That needs a logged-in npm account on the owner's machine, a manual step that can be run from the wrong commit, and a package without a provenance statement. npm supports trusted publishing: the registry trusts a named workflow of a named repository through OpenID Connect, so no npm token is stored anywhere, and every version gets a provenance statement linking it to the commit and the workflow run. With staged publishing (npm 12), a trusted workflow can upload a version that stays hidden until a maintainer approves it with two-factor authentication; each trust relationship allows `npm publish`, `npm stage publish`, both or neither.

A release on GitHub can be published by an agent on the owner's instruction ([ADR 0012](0012-release-on-explicit-instruction.md)), while agents never publish to a package registry ([autonomy levels](../../../../policies/autonomy-levels.md#release-on-instruction)). A workflow that publishes to npm on every GitHub Release would let an agent publish to npm.

## Options

1. **Keep `npm publish` by hand.** No CI changes; no provenance, a login on a personal machine, and room for publishing the wrong commit.
2. **Trusted publishing with `npm publish`, behind an approval in GitHub.** The publish job runs in a protected GitHub environment whose required reviewer is the owner. The version is public as soon as the job runs, and the human step is a GitHub approval, not npm two-factor authentication.
3. **Trusted publishing with `npm stage publish`.** The workflow stages the version on npm: it is uploaded with provenance but stays hidden, and becomes public only when the owner approves it on npm with two-factor authentication. The trust relationship allows staging only, so the workflow cannot publish by itself.

## Decision

Option 3.

- `.github/workflows/publish.yml` (in the framework repository) runs when a GitHub Release is published. Its job uses the `npm` environment, which allows deployments only from `v*` tags, and has `id-token: write` for OIDC and nothing else beyond reading the repository.
- The job checks out the release tag, fails if the tag is not `v` plus the version in `package.json`, generates the runtime files, runs `npm run check`, and runs `npm stage publish` with npm 12 (staged publishing).
- On npm, the package `@vectora-os/kit` trusts the GitHub Actions publisher `vectora-os/kit`, workflow `publish.yml`, environment `npm`, with `npm stage publish` allowed and `npm publish` not allowed. The package settings require two-factor authentication and disallow tokens.
- The owner approves the staged version with two-factor authentication: `npm stage list @vectora-os/kit`, then `npm stage approve <stage-id>`, or on npmjs.com.
- The workflow is part of this repository only and is not installed into projects.

## Consequences

- Releasing: merge the release, publish the GitHub Release (the owner, or an agent on the owner's instruction), then the owner approves the staged version on npm; it appears with provenance.
- An agent that publishes a release on instruction only stages a version; nothing becomes public without the owner's two-factor authentication.
- No npm token exists in GitHub or on a machine; losing the owner's GitHub or npm account is the remaining risk.
- A staged version occupies its version number: to stage it again, the owner rejects it first (`npm stage reject <stage-id>`).
- Changing the workflow file name or the environment name breaks the trust until it is updated on npm as well.
