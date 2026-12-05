# RFC and review against ADRs

The ADR template — [adr.md](adr.md); options analysis — [decision-record.md](decision-record.md). Here — the RFC and the review of code or a specification against accepted ADRs.

## RFC

```markdown
# RFC: <question>

Author: <role>. Status: draft | under discussion | decided.
Affected ADRs: <links>.

## Question and urgency
What needs to be decided and what breaks without a decision.

## Constraints
- Invariant or requirement — link to the source.

## Options
| Axis | Option A | Option B | Change nothing |
| --- | --- | --- | --- |
| Correctness and invariants | | | |
| Security and data isolation | | | |
| Performance (measurement or measurement plan) | | | |
| Cost | | | |
| Operations | | | |
| Complexity and maintenance | | | |
| Reversibility | | | |

## Consultations
Role — comment — how it was addressed.

## Decision
Option, who decided, date. Link to the ADR.
```

## Review report against ADRs

```markdown
## Review of <subject> against ADRs

| ADR | Verdict | Discrepancy (file:line) | Consequence | Action |
| --- | --- | --- | --- | --- |
| 0003 | conforms | — | — | — |
| 0007 | discrepancy | src/...:42 | | fix the code / new ADR |

Open questions for the owner: ...
```

## Common discrepancies

| Sign in the code | What is at risk |
| --- | --- |
| A network call inside a database transaction | Concurrent access, lock time, consistency |
| Direct import of another module's internals | Module boundaries |
| A new broker, cache or queue without an ADR | The accepted stack and operations |
| A business rule or environment setting as a constant in code | Configurability, portability |
| A dependency added without justification | The accepted stack, supply chain security |
| A data query without checking the owner or access scope | Data isolation |
