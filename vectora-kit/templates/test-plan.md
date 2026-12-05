# Test plan

From acceptance criteria to tests ([`test-strategy`](../../.agents/skills/test-strategy/SKILL.md)).

```markdown
# Test plan: <feature>

Owner: qa-engineer · PRD: <link> · Risk areas: <list>

## Criteria to tests
| Criterion | Level (unit/integration/contract/E2E/manual) | Scenario incl. negative | Data | Evidence |
| --- | --- | --- | --- | --- |

## Mandatory scenarios
Access isolation (two tenants/users), concurrency, idempotency, failure of each external dependency.

## Non-functional
Performance, accessibility, compatibility — with owners.

## Environments and data
Synthetic data only.

## Exit criteria
```
