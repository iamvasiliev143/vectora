# Technical proposal

Technical or solution design for a feature or system, before implementation. Diagrams as code (C4) per [`architecture-documentation`](../../.agents/skills/architecture-documentation/SKILL.md).

```markdown
# Technical proposal: <title>

Author: <agent> · Status: draft | in review | approved · PRD: <link> · Related ADRs: <links>

## Goals and non-goals
## Context diagram (C4 level 1)
## Containers and components (C4 levels 2–3)
## Contracts
| Contract | Producer → consumer | Format | Owner | Version |
| --- | --- | --- | --- | --- |
## Data
Entities, ownership, personal data, retention.
## Non-functional requirements
Latency, availability, scale, security, observability — numbers from approved documents.
## Failure modes
| Failure | Detection | Behaviour | Recovery |
| --- | --- | --- | --- |
## Rollout and rollback
## Alternatives considered
## Open questions
```
