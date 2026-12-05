# Brief and PRD

The templates are filled in within the task or in the `docs/` document the owner assigned. A new document is added to the table of contents per the `documentation` skill.

## Feature brief

```markdown
# Brief: <title>

Owner: <role>. Status: draft | under review | accepted.
Scope: next release | later (link to the scope document or the owner's decision).

## Problem and value
For whom and why: types of users and external systems.

## Constraints
Product boundaries, mandatory integrations, affected invariants (links).

## In scope / out of scope

## Facts and assumptions
- Fact — link to a document.
- Assumption — who verifies it and how.

## External decisions
Question — addressee — which work it unblocks — deadline.

## Metrics
Metric — source — threshold.

## Open questions
Question — addressee — the step that needs the answer.
```

## Requirements specification

```markdown
# Requirements: <title>

Brief: link. Canon: ADRs, specifications, contracts.

## Scenarios
| # | Participant | Input | Expected result | Canon |
| --- | --- | --- | --- | --- |

## Permissions and audit
Role — action — whether a second person's confirmation is needed — what goes into the audit.

## Invariants and risks
Which invariants from AGENTS.md are affected and how they are preserved. "Not affected" is a conclusion too.
Personal data, access, performance — a conclusion or a handover to the relevant agent.

## Data
What we store, where, for how long, who sees it.

## Non-functional requirements
Performance, availability, observability — with numbers.

## Acceptance criteria
| # | Done when | Environment | Evidence | Acceptance matrix row (if any) |
| --- | --- | --- | --- | --- |

## Out of scope

## Open questions
```

## Signs of a bad acceptance criterion

| Bad | Better |
| --- | --- |
| "The operation is reliable" | "Repeating a request with the same idempotency key does not create a second record; verified by an integration test on a real database" |
| "Users see only their own data" | "A request by user A for user B's resource returns `404`; a test with two users" |
| "The report is generated quickly" | "A report over 1 million records is generated in ≤ 30 s on the environment from the load profile" |
| "Convenient search" | "A name prefix search returns the first 20 results sorted by date in ≤ 300 ms (p95)" |
