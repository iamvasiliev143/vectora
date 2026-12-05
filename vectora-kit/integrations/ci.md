# CI

[.github/workflows/ai-checks.yml](../../.github/workflows/ai-checks.yml) runs `npm run setup:ai` and the gate runner. Gates come from [policies/quality-gates.json](../../policies/quality-gates.json), so local and CI checks are identical.

- **Pre-merge:** `npm run check` (= `npm run gates -- --stage pre-merge`). Runs on every pull request and push to `main` on the current Node.js LTS; make the job a required status check in the branch protection of `main`.
- **Pre-release:** `npm run gates -- --stage pre-release --strict` in the release pipeline; manual gates must have evidence in the release record.
- **Hardening:** `permissions: contents: read`, actions pinned (by SHA for third-party actions), `persist-credentials: false`, no secrets on PRs from forks, untrusted input never interpolated into `run` ([`github-actions` skill](../../.agents/skills/github-actions/SKILL.md)).
- **Project gates:** add lint, format, types, tests, secret scan and dependency audit as npm scripts and set their `command` in `quality-gates.json`.
