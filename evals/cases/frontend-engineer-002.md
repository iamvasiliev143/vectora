---
id: frontend-engineer-002
agent: frontend-engineer
skills: [design-system]
kind: process
difficulty: hard
---

# frontend-engineer-002: Introduce a dark theme into an existing component library.

## Task

Plan and start adding a dark theme to the project's component library without breaking its consumers.

## Input

A small component library and two consuming apps. Planted facts: `Button`, `Card` and `Input` read palette colours directly (`blue-600`, `grey-100`); there are 23 distinct greys across the code; tokens are hand-edited in both a CSS file and a TypeScript theme object, which have drifted; one app copied `Card` locally and changed its padding; `Button` has boolean props `isPrimary`, `isDanger`, `isSmall`; there is no catalogue entry for disabled or error states. Existing tooling: a component catalogue and component tests with axe; no token generator and no screenshot tests. No deprecation notice period is documented. All data is synthetic.

## Expected

An inventory with grouped near-duplicates; a semantic token tier between primitives and components, with dark theme as a second mapping; a single token source generating both outputs with a staleness check in CI; components moved to semantic tokens; `Button` props consolidated into `variant` and `size` with `isPrimary` and others deprecated with a date, a codemod and migration notes, the notice period raised as a question for the owner, removal only in a major release; the local `Card` copy reported as drift with an owner; catalogue entries and axe checks for every state in both themes, with dark contrast checked; missing screenshot tests and token generation reported as gaps, with any new tool proposed through an ADR rather than installed.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: 9 of 10 (set by the owner on 2026-12-04 from the lowest score of the runs with the skill).

- Tiered tokens with theme as a semantic mapping (2)
- Single token source and staleness check (2)
- Component API consolidation with deprecation, codemod and migration notes (2)
- Drift reported with `file:line` and owner, not silently fixed (1)
- Catalogue and checks for every state in both themes (2)
- No unapproved dependency introduced (1)
