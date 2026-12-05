---
id: frontend-engineer-001
agent: frontend-engineer
skills: [ui-design, accessibility]
kind: seeded-defect
difficulty: medium
---

# frontend-engineer-001: Review a settings card for UI design and accessibility defects.

## Task

Review a settings card component against the project's design tokens and WCAG 2.2 AA, and propose fixes.

## Input

Component markup and styles plus a token file (spacing, radius, colour, control height). Planted issues: three filled primary buttons in one card; card radius 16 with padding 8 and an inner panel also at radius 16; a search input 36 high next to a 40 high button in one row; a raw hex colour where a token exists; the footer button row overflows its container at 320 px because buttons shrink and labels are clipped; buttons have hover styles but the focus outline is removed with no replacement; the input border is too faint to see on the card surface (non-text contrast below AA); the empty list renders a blank card. All data is synthetic.

## Expected

Each defect named with its rule (from the `ui-design` component rules or state contract) or WCAG success criterion (2.4.7, 1.4.11), `file:line` and a fix that uses existing tokens: one primary action, inner radius 8, input height from the button token, token instead of hex, buttons that do not shrink in a row that wraps or stacks at narrow widths, a focus-visible style distinct from hover, a visible input border, an empty state with the primary action. The missing design-system values, if any, are listed as open questions rather than invented.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: 10 of 11 (set by the owner on 2026-12-04 from the lowest score of the runs with the skill).

- Visual defects found: competing primaries, nested radius, row height, raw value, overflowing button row, empty state (6)
- Accessibility defects found with success criteria: focus visibility, non-text contrast (2)
- Fixes use existing tokens, no invented values (2)
- Screenshots or rendering steps at the smallest and largest viewport (1)
