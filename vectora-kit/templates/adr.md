# ADR

Architecture Decision Record, per the [ADR rules](../../docs/adr/README.md). File `docs/adr/NNNN-short-name.md`; created as `proposed`; only a human sets `accepted`. Major decisions link their council record. Scaffold: `npm run new -- adr "<title>"`.

```markdown
# NNNN. <Short decision title>

Status: proposed
Date: YYYY-MM-DD
Deciders: <human role>; council: <link to council record or "not required — reason">
Refines / Supersedes: <ADR links or —>

## Context

The problem, constraints and requirements; links to PRD, RFC, Project Brain entries.

## Options

1. Option A — pros, cons, cost, risks, reversibility.
2. Option B — …
3. Change nothing — …

## Decision

What was chosen and why; link to the decision record.

## Consequences

What changes, what becomes harder, which checks, documents and agents need updating; reversal conditions.
```
