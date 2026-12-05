# Roadmap and future vision

Where the framework goes after this foundation. Every step that adds infrastructure, dependencies or authority needs an ADR and a human decision; autonomy grows only with evidence ([autonomy levels](../../policies/autonomy-levels.md#raising-autonomy)).

## Maturity model

| Level | Name | Characteristics | Status |
| --- | --- | --- | --- |
| 1 | AI coding assistant | One agent, ad-hoc prompts | superseded |
| 2 | AI development team | Roles, skills, task workflow, independent review | the original template |
| 3 | AI software company | Departments, 37 agents (one per zone of responsibility), decision analyst, councils, Project Brain, gates, evals, KPIs | **this repository** |
| 4 | Autonomous engineering organization | Long-running autonomous work across projects, self-improvement under governance | roadmap below |

## Next capabilities

| Capability | Design hook already in place | Next step (each via ADR) |
| --- | --- | --- |
| Autonomous planning | Workflows as data-like documents; task cards; orchestration skill | Machine-readable workflow definitions executed by an orchestrator service that pauses at human checkpoints |
| Self-improving agents | Evals, KPIs, metrics dictionary, `ai-evaluator`, `agent-engineer` | Automatic proposals of agent/skill changes from failing evals and postmortems; human-approved, regression-gated |
| Cross-repository knowledge | `externalSources` in Project Brain | Federated index across repositories; shared organization-level brain repository |
| Organization-wide memory | Typed brain entries, freshness reviews | MCP server over the brain (`brain -- query --json`); semantic search via an approved vector store |
| Long-running autonomous tasks | Task states, checkpoints, retry and delegation limits | Durable task runner with checkpoint files and resumable sessions; budgets per task |
| Persistent AI memory | Project Brain + handoff capture | Per-agent memory scoped to zones, reviewed like brain entries |
| Collaborative AI teams | Councils, debate, parallel groups in workflows | Concurrent sessions with shared task board and lock-free allowed-file partitioning |
| Agent marketplace | Skill intake via quarantine and `skills-lock.json`; agent and skill schemas | Signed agent/skill packages, provenance and eval evidence required for intake |
| Enterprise governance | Policies, approval matrix, councils, audit trail in git | Policy-as-code enforcement in CI; per-org policy packs; compliance evidence export |
| Multi-project coordination | `delivery-manager`, `product-manager`, profiles per project | Organization registry of projects, shared roadmaps and dependency graph across repositories |
| Model routing per role | `model-usage` policy, cost KPIs | Generator support for per-agent model and effort fields, chosen by eval evidence |

## Principles for evolution

- Keep the canonical sources tool-neutral; add runtime adapters instead of forking content.
- Never trade away independence of review or human approval for speed.
- Every new capability ships with its schema, validator, docs and eval cases.
