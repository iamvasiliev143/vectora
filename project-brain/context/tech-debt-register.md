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
| TD-1 | No automated axe checks in E2E: an exception to rule 6 of [vectora-kit/standards/accessibility.md](../../vectora-kit/standards/accessibility.md), accepted by the product owner on 03.12.2026 (VX-14, PR #39). Until it is removed, a11y in E2E is covered by hand-written checks: WCAG AA contrast of the rendered text (including hover and focus), keyboard flow, focus return from dialogs, and reflow at 320 px | `apps/web/e2e/shell.spec.ts` | Rules that axe checks and these tests do not (names, roles, ARIA misuse) are caught only in review; the PR #39 review found two contrast failures that the token-level test had missed | S: ADR on `@axe-core/playwright` (new dev dependency) plus a scan per page and dialog in E2E | Before the first public release, or with the first module that adds forms | `qa-engineer` | 03.12.2026, VX-90: the forms trigger fired with the sign-in and setup screens; the hand-written checks were extended to them (contrast in both themes, keyboard order, field-to-error link, 320 px reflow in `apps/web/e2e/auth.spec.ts`). The axe ADR is still due before the first public release. Removal condition: the ADR is accepted and an axe scan runs in `pnpm nx e2e web` with no violations |
| TD-2 | The web app's initial bundle is over its 500 kB warning budget (529 kB raw after VX-93, which added 2.9 kB of lazy-route wiring; 526 kB after VX-90, 483 kB before it). `@angular/forms` (≈50 kB) is hoisted into `main` because Taiga cdk modules already there import it, now that two lazy screens (sign-in, setup) use reactive forms | `apps/web` (build budget in `project.json`) | Every first load downloads forms code most visits never use; the build prints a budget warning that hides new regressions | S–M: keep forms out of `main` (native inputs with signals, or Angular signal forms when they are stable), or a recorded decision to raise the budget | Before the first public release | `frontend-engineer` | Removal condition: initial bundle under the 500 kB budget, or the product owner raises the budget with a reason |

## Sources

- [technical-debt-management skill](../../.agents/skills/technical-debt-management/SKILL.md)
