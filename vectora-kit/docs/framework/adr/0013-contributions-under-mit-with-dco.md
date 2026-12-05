# 0013. Contributions to the framework source under MIT with a DCO sign-off, no CLA

Status: accepted
Date: 2026-12-02
Deciders: repository owner; council: not convened (the owner's decision, made together with the CLA of the organization's `core` repository)
Refines: [0010](0010-repository-governance.md)

## Context

The organization's product repository `core` is licensed under AGPL-3.0 and accepts contributions under a Contributor License Agreement: without it, contributed code could not be offered under commercial terms (hosted and enterprise editions). The question is whether the framework source needs the same.

Vectora Kit is licensed under MIT. On GitHub, contributions to a repository are licensed under the repository's license unless agreed otherwise ("inbound = outbound", GitHub Terms of Service, section D.6). MIT already allows anyone, the maintainers included, to use, sublicense and sell the code, also inside proprietary products, as long as the license notice is kept. What MIT does not give is a statement that the contributor had the right to submit the change, for example that an employer does not own it.

`CONTRIBUTING.md` says nothing about the license of contributions.

## Options

1. **Nothing.** Inbound = outbound under MIT by default; no record that the contributor had the right to submit.
2. **A CLA, as in `core`.** Gives a patent grant and the right to relicense, which MIT already allows in practice. Costs every first-time contributor a legal document and the project a signing bot, in the repository that is meant to be the easiest entry point.
3. **MIT inbound = outbound, stated in `CONTRIBUTING.md`, with a Developer Certificate of Origin sign-off on every commit.** The DCO 1.1 is a short, widely used statement (Linux, Git, GitLab) made with `git commit -s`. It records that the contributor had the right to submit the change under the project's license.

## Decision

Option 3.

- `CONTRIBUTING.md` states that contributions are accepted under MIT and that there is no CLA, explains the sign-off and how to fix a pull request without it. `README.md` links to it.
- **`dco` check** (`.github/workflows/dco.yml`, `.github/scripts/check-dco.mjs`): every non-merge commit of a pull request that is not on the base branch must carry `Signed-off-by` with the email of the commit's author (case-insensitive). Merge commits and bots (author name ending in `[bot]`) are exempt. Plain Node.js and git, no third-party action or app.
- `dco` is a required check in `.github/rulesets/main-pr-and-checks.json`; the workflow and the script are excluded from installation (`vectora-kit/manifest.json`), so projects that install Vectora Kit get neither.
- The sign-off rule is not added to the installed [commit standard](../../../standards/commits.md): it is a rule of this repository, not of projects.

## Consequences

- Every contributor, the maintainer and agents included, commits with `git commit -s`. A pull request with an unsigned commit is blocked until it is rebased with `--signoff`. Commits already on `main` are never checked.
- An agent commits under the identity of the person it works for; that person's sign-off is what certifies the commit, so the person must review what they sign off.
- The check runs the script from the pull request (`pull_request` event, read-only token). A pull request that weakens the script changes `.github/`, which needs the code owner's review (`.github/CODEOWNERS`).
- No patent grant beyond what MIT implies. Accepted: the framework is Markdown, JSON and dependency-free Node.js scripts.
- Code that moves from `core` into Vectora Kit (for example, modules extracted from it) is relicensed under MIT by the maintainers; the `core` CLA grants them that right for external contributions.
- Taking effect needs a repository admin: the updated ruleset is applied on GitHub (as in [0010](0010-repository-governance.md)).
- Reversal: remove `dco` from the ruleset and delete the workflow and the script; the license of contributions stays MIT.
