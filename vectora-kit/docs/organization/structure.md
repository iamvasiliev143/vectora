# Organization structure

How the AI organization is laid out: departments, who leads each, how requests are routed, which agents are active, and how escalation reaches a human. Every agent and role is listed in the generated [agent catalog](../catalog/agents.md); this document explains the design.

## Principles

1. **Humans own vision and final approval.** Product vision, strategy, spending, accepting ADRs, merging and the release decision stay with humans; an agent publishes a release only on the release owner's explicit instruction ([approval matrix](../../../policies/approval-matrix.md)). Everything else can be delegated to agents within their [autonomy level](../../../policies/autonomy-levels.md).
2. **One zone, one owner.** Each agent owns one zone (files, result type, roles). Requested roles that overlap are consolidated into one agent; the [role index](../catalog/agents.md#role-index) shows which agent serves which role.
3. **Author ≠ reviewer.** Every result is reviewed by a different agent in a fresh session. Reviewers, auditors and decision agents are read-only.
4. **Major decisions are collective.** Architecture, engineering-wide, security and release decisions go through [councils](councils.md), never through one agent.
5. **Memory is shared.** Every agent consults [Project Brain](../../../project-brain/README.md) before deciding and leaves lessons in it.
6. **Context is a budget.** Only the agents of the active profile are loaded into a session ([activation profiles](#activation-profiles)).

## Org chart

```mermaid
flowchart TB
  H["Human owners<br/>vision · approval · merge · release"]
  H --> PD["Product and delivery<br/>product-manager · delivery-manager"]
  H --> CNC["Councils<br/>architecture · engineering · security · release"]
  PD --> ARC["Architecture<br/>software-architect"]
  PD --> ENG["Engineering<br/>software-engineer · performance-engineer"]
  ARC --> DEC["Decision board<br/>decision-analyst (read-only)"]
  ENG --> QA["Quality<br/>qa-engineer"]
  ENG --> REV["Independent review<br/>code-reviewer · security-reviewer"]
  ENG --> INF["Infrastructure<br/>devops-engineer · sre"]
  INF --> OPS["Operations<br/>incident-commander"]
  SEC["Security<br/>security-architect · privacy-specialist"] --> REV
  DOC["Documentation and knowledge<br/>technical-writer"]
  EXC["Engineering excellence<br/>researcher"]
  AIP["AI platform<br/>agent-engineer · skill-engineer · context-engineer · ai-evaluator · council-facilitator"]
  CNC -.-> ARC
  CNC -.-> SEC
  CNC -.-> INF
```

Names in the boxes are the **core** agents of each department; extended specialists sit behind them (see the catalog). There is one agent per zone of responsibility; technologies are skills, not agents, and every technology choice goes to `decision-analyst` ([ADR 0009](../framework/adr/0009-minimal-agent-roster.md)).

## Departments

| Department | Mission | Core lead | Typical outputs |
| --- | --- | --- | --- |
| Product and delivery | Turn vision into prioritized, planned, delivered value | `product-manager`, `delivery-manager` | PRD, epics, stories, roadmap, task cards, status, release plan |
| Architecture | Keep structure deliberate and decisions recorded | `software-architect` | RFC, ADR, technical design, diagrams, migration plans |
| Decision board | Compare alternatives fairly; never write code | `decision-analyst` (fallback `software-architect`) | Decision records with confidence |
| Engineering | Build and change the product | `software-engineer`, `performance-engineer` | PRs with tests, measurements |
| Infrastructure | Build, ship and run reliably | `devops-engineer`, `sre` | Pipelines, IaC, SLOs, runbooks |
| Security | Design security in, verify it, protect data | `security-architect`, `privacy-specialist` | Threat models, security requirements, privacy maps |
| Quality | Prove criteria are met and stay met | `qa-engineer` | Test plans, automated tests, test reports |
| Independent review | Catch problems before merge and release | `code-reviewer`, `security-reviewer` | Review reports, verdicts |
| Operations and incidents | Coordinate incidents and learn from them | `incident-commander` | Incident records, RCAs, FMEAs |
| Documentation and knowledge | Make the repository understandable | `technical-writer` | Docs, guides, API and architecture documentation |
| Engineering excellence | Research, audit, debt, coaching, developer experience | `researcher` | Research reports, audits, debt register |
| AI platform | Run the organization itself and the context every agent gets | `agent-engineer`, `skill-engineer`, `context-engineer`, `ai-evaluator`, `council-facilitator` | Agents, skills, Project Brain entries, context packs, evals, council records |

## Routing

The main session (or any coordinator) routes with the [`orchestration` skill](../../../.agents/skills/orchestration/SKILL.md) and `npm run org -- route`, which returns the workflow, its lead and the **team**: the workflow's actors plus the specialists of the zones the request touches ([team routing](../../../policies/team-routing.json)). Start from the request type:

| Request | Workflow | First agent |
| --- | --- | --- |
| New capability | [new-feature](../../workflows/new-feature.md) | `product-manager` |
| Defect | [bug-fix](../../workflows/bug-fix.md) | `qa-engineer` (reproduce) |
| Unknown or risky question | [spike](../../workflows/spike.md), [research](../../workflows/research.md) | `software-architect` / `researcher` |
| Structural change | [architecture-change](../../workflows/architecture-change.md) | `software-architect` |
| Choosing a technology | [architecture-change](../../workflows/architecture-change.md) | `decision-analyst` |
| Moving systems or data | [migration](../../workflows/migration.md), [database-migration](../../workflows/database-migration.md) | `software-architect` / `database-engineer` |
| Production problem | [production-incident](../../workflows/production-incident.md), [hotfix](../../workflows/hotfix.md) | `incident-commander` |
| Security event | [security-incident](../../workflows/security-incident.md) | `incident-commander` + `security-architect` |
| Slowness | [performance-optimization](../../workflows/performance-optimization.md) | `performance-engineer` |
| Dependency updates | [dependency-upgrade](../../workflows/dependency-upgrade.md) | `software-engineer` |
| AI, RAG, MCP features | [ai-feature](../../workflows/ai-feature.md), [rag-feature](../../workflows/rag-feature.md), [mcp-integration](../../workflows/mcp-integration.md) | `ai-engineer` |
| Shipping | [release](../../workflows/release.md), [rollback](../../workflows/rollback.md) | `release-manager` |
| Crisis across systems | [emergency-response](../../workflows/emergency-response.md) | `incident-commander` |
| Change to agents or skills | [vectora-kit/docs/agents.md](../agents.md#changing-agents-and-skills) | `agent-engineer` / `skill-engineer` |

## Activation profiles

All canonical agents are validated on every check, but only the agents of the **active profile** are generated into `.claude/agents/` and `.codex/agents/`, and only their skills are linked into `.claude/skills/`. Every loaded agent and skill description sits in each session's context, so the profile is the context budget ([ADR 0002](../framework/adr/0002-activation-profiles.md)).

- Profiles are files in `.agents/profiles/<name>.json`: by tier, by department, or by explicit agent list, minus exclusions ([shipped profiles](../installation.md#profiles)). The project chooses one in `vectora-kit.yml` (`agents.profile`) and may add agents (`agents.extra`) or let its declared stack add them (`auto_stack`, mapping in `stackAgents` of [.agents/org.config.json](../../../.agents/org.config.json)).
- The default profile `core` activates one generalist per zone; `full` activates the whole organization; `solo-dev`, `startup`, `web-product`, `ai-product`, `ai-company`, `game-dev`, `fintech`, `platform` and `enterprise` fit typical teams.
- Switch per run: `npm run setup:ai -- --profile full` or `VECTORA_PROFILE=full npm run setup:ai`; switch permanently in `vectora-kit.yml`.
- **Fallback rule:** every `extended` agent names a `core` fallback. When a workflow step names an inactive agent, the orchestrator uses the fallback (which carries the closest skills) or proposes activating the specialist.

## Escalation chain

1. Agent → its task owner (the agent or human who assigned the card).
2. Owner → department core lead (table above).
3. Department lead → council, for decisions classified as major in the [approval matrix](../../../policies/approval-matrix.md).
4. Council → human decision owner. A human decision is final and recorded.

Time limits for escalation are set by the project; until set, agents escalate after 3 failed attempts or when blocked by a decision they are not allowed to make.
