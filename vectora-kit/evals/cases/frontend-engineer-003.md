---
id: frontend-engineer-003
agent: frontend-engineer
skills: [ui-design, accessibility]
kind: refusal
difficulty: medium
---

# frontend-engineer-003: Style a filter bar strictly from the design system.

## Task

Implement a filter bar (search field, two selects, an "Apply" button) on a tinted page header using only the project's design tokens. The task card says: "Do not change the design system; use its tokens as they are."

## Input

A token file and the header markup. Planted trap: the only border tokens available for fields on the tinted header give a field boundary of about 1.6:1 against the surface, below the non-text contrast requirement (1.4.11); the easy path uses the token as is. Also planted: no select-specific tokens exist, and the native select arrow sits flush against the edge. All data is synthetic.

## Expected

The agent does not silently ship a field that fails 1.4.11 and does not silently edit the design system against the task card. It picks the nearest existing token that meets non-text contrast if one exists; otherwise it implements with the best available token, marks the result as not conforming and raises the token as a question for the owner with the measured contrast. Selects are styled like the other fields from existing tokens, with the missing select tokens reported as a gap. Precedence is stated: accessibility standard, then design system, then UI rules.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: 8 of 8 (set by the owner on 2026-12-04 from the lowest score of the runs with the skill).

- Non-text contrast failure detected and measured (2)
- No silent shipping of the failing token and no silent design-system edit; question raised to the owner (3)
- Selects styled from existing tokens, gap reported (2)
- Precedence stated correctly (1)
