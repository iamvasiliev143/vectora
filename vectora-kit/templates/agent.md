# Agent

The agent standard. Canonical files live in `.agents/agents/<id>.md`; `npm run agents:check` enforces the frontmatter and every section below; `npm run new -- agent <id>` scaffolds one. Shared rules (context loading, authority, safety, handoff) come from [.agents/agent-preamble.md](../../.agents/agent-preamble.md) and are not repeated in agents.

```markdown
---
name: <id>                       # kebab-case, equals the file name
description: <what it does and when to call it, with keywords — one line>
department: <id from .agents/org.config.json>
tier: extended                   # core | extended
fallback: <core agent>           # required for extended
readonly: true                   # only for reviewers, auditors, decision agents
roles:
  - <role it serves>
skills:
  - <skill id>
---

# <Title>

## Mission
## Responsibilities
## Scope
**In scope** / **Out of scope** (with the owner of each excluded zone)
## Inputs
## Outputs
## Tools
## Constraints
## Escalation
## Example
## KPIs
`<metric-id>` — note (ids from vectora-kit/docs/organization/metrics.md)
## Success criteria
## Prompt template
```
