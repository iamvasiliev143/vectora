---
type: context
title: Technical debt register
status: active
date: 2026-12-03
owner: context-engineer
tags: [technical debt, hotspots, maintainability]
review_by: 2027-05-30
---

# Technical debt register

## Summary

Known technical debt with its interest (cost of keeping it) and the plan to pay it down. Owner: `software-architect`.

## Details

| ID | Debt | Location | Interest (evidence) | Fix cost | Priority | Owner | Plan |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TD-1 | No automated axe checks in E2E: an exception to rule 6 of [standards/accessibility.md](../../standards/accessibility.md), accepted by the product owner on 03.12.2026 (VX-14, PR #39). Until it is removed, a11y in E2E is covered by hand-written checks: WCAG AA contrast of the rendered text (including hover and focus), keyboard flow, focus return from dialogs, and reflow at 320 px | `apps/web/e2e/shell.spec.ts` | Rules that axe checks and these tests do not (names, roles, ARIA misuse) are caught only in review; the PR #39 review found two contrast failures that the token-level test had missed | S: ADR on `@axe-core/playwright` (new dev dependency) plus a scan per page and dialog in E2E | Before the first public release, or with the first module that adds forms | `qa-engineer` | Removal condition: the ADR is accepted and an axe scan runs in `pnpm nx e2e web` with no violations |

## Sources

- [technical-debt-management skill](../../.agents/skills/technical-debt-management/SKILL.md)
