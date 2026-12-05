# Task card and dependency graph

Used by `delivery-manager` (`delivery-planning` skill) and every agent checking Definition of Ready: a card is ready when owner, allowed files, input and "Done when" are filled in.

## Task card

```markdown
# <ID>. <Result in one sentence>

State: <per vectora-kit/docs/agents.md, section "Task states">
Owner (agent): <agent id from vectora-kit/docs/catalog/agents.md; fallback if inactive>. Responsible human: <role>.
Input: <specification, ADR, contract version>.
Acceptance matrix row: <number, if the project has a matrix>.

## Allowed files
- src/<module>/**

## Done when
- <observable result> — environment — evidence.

## Checks
- npm run check
- npm run check:docs (if documentation changed)
- npm run agents:check (if agents or skills changed)

## Independent review
code-reviewer; security-reviewer (authorization, secrets, external integrations, invariants); privacy-specialist (personal data).

## Dependencies
Blocked by: <ID or external: access, agreement, decision — addressee, deadline>. Unblocks: <ID>.
```

A card can be a GitHub Issue (fields are body sections, the state is a column in GitHub Projects) or a page in a Notion database (fields are properties). The project chooses the format.

## Dependency graph

```text
T-1 → T-2   (API contract before parallel work on client, server and tests)
EXT: access to the partner's test environment (addressee, deadline) → T-5
Critical path: T-1 → T-2 → T-5
```

Status reports — [status-report.md](status-report.md); release readiness — [release review checklist](../checklists/release-review.md).
