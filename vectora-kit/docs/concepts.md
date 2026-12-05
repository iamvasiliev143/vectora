# Concepts

The framework in one page. Precise definitions are in the [glossary](../../docs/glossary.md).

| Concept | What it is | Where |
| --- | --- | --- |
| **Agent** | A profile with one zone of responsibility: mission, responsibilities, scope, inputs, outputs, tools, constraints, escalation, KPIs, a prompt template. Instantiated per task. | `.agents/agents/`, [catalog](catalog/agents.md) |
| **Role** | A job title the organization recognizes. Several roles can be served by one agent (deliberate consolidation). | [role index](catalog/agents.md#role-index) |
| **Department** | A group of agents with a shared mission and a core lead. | [structure](organization/structure.md#departments) |
| **Tier** | `core` (generalists, active by default) or `extended` (specialists with a core fallback). | agent frontmatter |
| **Profile** | The set of agents loaded into a runtime; the context budget. | [activation profiles](organization/structure.md#activation-profiles) |
| **Preamble** | Rules shared by every agent, injected at generation. | [.agents/agent-preamble.md](../../.agents/agent-preamble.md) |
| **Skill** | A reusable method: purpose, inputs, outputs, steps with "Done when", best practices, mistakes, example, prompt. | `.agents/skills/`, [catalog](catalog/skills.md) |
| **Workflow** | A multi-agent process with actors, sequence, parallel groups, checkpoints, gates, escalation and artifacts. | [vectora-kit/workflows/](../workflows/README.md) |
| **Playbook** | Step-by-step response to an operational situation; humans act, agents assist. | [vectora-kit/playbooks/](../playbooks/README.md) |
| **Task card** | The contract for one piece of work: owner, allowed files, input, acceptance criteria. | [template](../templates/task-card.md) |
| **Handoff report** | Result, changed files, evidence, limitations, questions, next owner. | [template](../templates/handoff-report.md) |
| **Decision agent** | A read-only agent that compares options and recommends with a confidence score; never writes code. | [decision board](catalog/agents.md#decision-board) |
| **Council** | A chartered group of agents that recommends on major decisions after blind positions, critique and a tally. | [councils](organization/councils.md) |
| **Debate mode** | Structured rounds between opposing agents to expose the crux of a disagreement. | [protocol](organization/debate-and-consensus.md) |
| **Project Brain** | One search entry point over all project knowledge plus typed entries for lessons, incidents, reports. | [project-brain/](../../project-brain/README.md) |
| **Quality gate** | An automated command or an evidence requirement a change must pass at a stage. | [quality gates](../../policies/quality-gates.md) |
| **Autonomy level** | What an agent may do alone (L0 advise … L3 coordinate); L4 (operate production) is human-only. | [autonomy levels](../../policies/autonomy-levels.md) |
| **KPI** | A metric from the dictionary attached to an agent; targets set by humans. | [metrics](organization/metrics.md) |
| **Eval case** | A reference task with a rubric proving an agent or skill works. | [vectora-kit/evals/](../evals/README.md) |

## Lifecycle of a request

```mermaid
flowchart LR
  R[Request] --> O[Orchestrator<br/>classify · consult brain]
  O --> W[Workflow]
  W --> T[Task cards]
  T --> A[Agents in parallel<br/>fresh sessions]
  A --> G[Quality gates]
  G --> RV[Independent review]
  RV --> H{Human decision}
  H --> M[Merge / release]
  M --> B[Project Brain<br/>lessons · history]
  W -.major decision.-> C[Council] -.recommendation.-> H
```
