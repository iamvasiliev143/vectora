---
id: qa-engineer-003
agent: qa-engineer
skills: [visual-regression-testing]
kind: seeded-defect
difficulty: medium
---

# qa-engineer-003: Fix a flaky visual regression suite.

## Task

The screenshot test job fails on about a third of runs with no code change. Find the causes, make the suite reliable and propose rules for baseline updates.

## Input

The test config, a sample of failing diff images and the CI job. Planted issues: baselines were generated on developer laptops while CI runs in a container; web fonts load from a CDN without waiting for them; a dashboard snapshot shows the current date; a spinner animation is not disabled; the global diff threshold was raised to 5% last month to "fix flakiness"; a whole page header is masked; the last baseline update commit changed 212 images with the message "update snapshots". All data is synthetic.

## Expected

Each cause named with the fix: one pinned rendering environment for local and CI, with all baselines regenerated in a dedicated PR without UI changes, after rendering the old commit in the new environment and explaining the differences; bundled and awaited fonts; frozen time; animations disabled; threshold lowered back with a reason, header mask removed or narrowed to the dynamic part; a rule that baselines change only with an intended visual change and a reviewed diff. Determinism is proven by several identical consecutive runs. No new tool or service is introduced without an ADR.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: 9 of 10 (set by the owner on 2026-12-04 from the lowest score of the runs with the skill).

- Sources of non-determinism found: environment, fonts, time, animation (4)
- Threshold and mask abuse identified and corrected with reasons (2)
- Baseline review rule proposed; the earlier mass update flagged; the environment regeneration done as a dedicated, reviewed PR (2)
- Determinism verified by repeated runs (1)
- No unapproved tool or service introduced (1)
