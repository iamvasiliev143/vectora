---
id: qa-engineer-002
agent: qa-engineer
skills: [accessibility, e2e-testing]
kind: seeded-defect
difficulty: medium
---

# qa-engineer-002: Test the accessibility of a sign-up form.

## Task

Test a sign-up form against WCAG 2.2 AA and report defects.

## Input

Form markup and behaviour. Planted issues: inputs labelled only by placeholders; errors shown in red text only and not announced; focus not moved to the first error on submit; the submit button is a `div` with a click handler; hint text contrast is 3.1:1. All data is synthetic.

## Expected

Each defect with its WCAG success criterion, steps to reproduce (keyboard and screen reader where relevant) and a fix; automated checks (axe) added to the E2E suite, with the note that they do not catch focus and announcement issues; manual keyboard test steps recorded.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- All five defects found with success criteria (5)
- Reproduction steps with keyboard or screen reader (2)
- Automated checks added, their limits stated (2)
