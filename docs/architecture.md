# Framework architecture

How this repository works as an operating system for AI-native software engineering: its layers, the data flow from canonical sources to running agents, the repository layout, and the extension points. Decisions behind it: [ADR 0001–0005](adr/README.md).

## Layers

```mermaid
flowchart TB
  subgraph Governance["Governance — humans decide"]
    POL["policies/<br/>autonomy · approvals · gates · councils · safety"]
    CNC["Councils + debate protocol<br/>docs/organization/"]
  end
  subgraph Organization["Organization — who"]
    AG[".agents/agents/<br/>37 agents · zones · KPIs"]
    PRE[".agents/agent-preamble.md<br/>shared operating rules"]
    CFG[".agents/org.config.json<br/>departments · profiles"]
  end
  subgraph Methods["Methods — how"]
    SK[".agents/skills/<br/>133 skills"]
    WF["workflows/"]
    PB["playbooks/"]
    TPL["templates/ · checklists/ · standards/ · prompts/"]
  end
  subgraph Memory["Memory — what we know"]
    BR["project-brain/<br/>context · patterns · lessons · incidents · reports · releases"]
    DOCS["docs/ — ADRs · RFCs · glossary · catalog"]
  end
  subgraph Tooling["Tooling — enforcement"]
    SCR["scripts/<br/>sync · catalog · brain · council · gates · evals · validate"]
    EV["evals/"]
  end
  Governance --> Organization --> Methods
  Organization -.consults.-> Memory
  Tooling -.validates.-> Organization & Methods & Memory
```

| Layer | Question it answers | Canonical location |
| --- | --- | --- |
| Governance | Who may decide and approve what? What must every change pass? | [policies/](../policies/README.md), [docs/organization/](organization/structure.md) |
| Organization | Which agent owns which zone, with which skills, KPIs and fallbacks? | [.agents/agents/](catalog/agents.md), [.agents/org.config.json](../.agents/org.config.json) |
| Methods | How is each kind of work done, step by step? | [skills](catalog/skills.md), [workflows](../workflows/README.md), [playbooks](../playbooks/README.md), [templates](../templates/README.md), [checklists](../checklists/README.md), [standards](../standards/README.md), [prompts](../prompts/README.md) |
| Memory | What did we decide and learn? | [project-brain/](../project-brain/README.md), [ADRs](adr/README.md), [RFCs](rfc/README.md), [glossary](glossary.md) |
| Runtime | How does a task move: routing, planning, context, run state, review, evaluation? | [runtime/](../runtime/README.md) |
| Distribution | How does the framework get into a project and stay updated without overwriting it? | [installation](installation.md), `vectora-kit.yml`, `vectora-kit/lock.json` |
| Tooling | How is consistency enforced automatically? | [scripts/](../scripts/README.md), [evals/](../evals/README.md) |

## Data flow: from canonical files to running agents

```mermaid
flowchart LR
  A[".agents/agents/*.md"] --> S["npm run agents:sync<br/>(validate all · generate active profile)"]
  P[".agents/agent-preamble.md"] --> S
  C[".agents/org.config.json"] --> S
  C --> L["npm run skills:link"]
  K[".agents/skills/*"] --> L
  S --> CC[".claude/agents/*.md"]
  S --> CX[".codex/agents/*.toml"]
  L --> CS[".claude/skills/* (links)"]
  A --> CAT["npm run catalog → docs/catalog/"]
  K --> CAT
```

- **Validation covers everything; generation covers the active profile.** `agents:check` validates all agents and skills regardless of profile ([ADR 0002](framework/adr/0002-activation-profiles.md)).
- **Generated files are never edited or committed** except the catalog, which is committed and checked for freshness so the roster is readable on GitHub.

## Repository layout

| Path | Purpose | README |
| --- | --- | --- |
| `AGENTS.md`, `CLAUDE.md` | Entry point for every agent: project part plus the Vectora Kit block | — |
| `vectora-kit.yml`, `vectora-kit/lock.json` | Project configuration; installed framework version and file hashes | [installation](installation.md) |
| `.agents/agents/` | Canonical agents (schema: [templates/agent.md](../templates/agent.md)) | [catalog](catalog/agents.md) |
| `.agents/skills/` | Canonical skills (schema: [templates/skill.md](../templates/skill.md)) | [catalog](catalog/skills.md) |
| `.agents/agent-preamble.md`, `.agents/org.config.json` | Shared agent rules; departments, categories, profiles | — |
| `docs/` | Framework and product documentation, ADRs, RFCs, organization, generated catalog | [docs/README.md](README.md) |
| `policies/` | Autonomy, approvals, gates, councils, safety, data, models | [README](../policies/README.md) |
| `workflows/` | Multi-agent processes | [README](../workflows/README.md) |
| `playbooks/` | Incident and operational playbooks | [README](../playbooks/README.md) |
| `templates/` | One template per artifact | [README](../templates/README.md) |
| `checklists/` | Evidence checklists for gates | [README](../checklists/README.md) |
| `standards/` | Engineering standards | [README](../standards/README.md) |
| `prompts/` | Orchestration, council, review and brain prompts | [README](../prompts/README.md) |
| `project-brain/` | Persistent project knowledge | [README](../project-brain/README.md) |
| `evals/` | Reference cases for agents and skills | [README](../evals/README.md) |
| `examples/` | Worked end-to-end examples | [README](https://github.com/vectora-os/kit/tree/main/examples) |
| `integrations/` | Runtimes, GitHub, CI, Notion, MCP | [README](../integrations/README.md) |
| `runtime/` | Router, task planner, memory loader, executor, reviewer, evaluator | [README](../runtime/README.md) |
| `scripts/` | Zero-dependency tooling and its tests | [README](../scripts/README.md) |

Consolidations made on purpose: knowledge lives in `project-brain/` (no separate `knowledge/`); RFCs and ADRs live under `docs/` (the ADR checker enforces numbering there); framework architecture lives in this document (no separate `architecture/`); all tooling lives in `scripts/` (no separate `tools/`); role-specific prompts live in agents and skills, only orchestration prompts in `prompts/`.

## Extension points

| To add | Do | Validated by |
| --- | --- | --- |
| An agent | `npm run new -- agent <id>`; fill the sections; `npm run catalog && npm run agents:sync` | `agents:check`, `catalog:check` |
| A skill | `npm run new -- skill <id>`; attach to an agent | `agents:check` |
| A department, category or profile | Edit `.agents/org.config.json` | `agents:check` |
| A workflow, playbook, checklist, standard | Copy an existing one; link it from the directory README | `check:framework` |
| A quality gate | Add to `policies/quality-gates.json` | `gates` |
| A council or charter change | Edit `policies/councils.json` + `docs/organization/councils.md` | council tests |
| A knowledge type | Add to `project-brain/brain.config.json` | `brain -- check` |
| Cross-repository knowledge | Add a path to `externalSources` | `brain -- query` |
| An eval case | `evals/cases/<agent>-NNN.md` | `evals` |
| A metric | Add a row to [metrics](organization/metrics.md) | `agents:check` (KPI ids) |

## Design principles

1. **Single source of truth** — every fact, rule and template has one home; everything else links.
2. **Schema over convention** — every artifact type has a schema enforced by a zero-dependency script.
3. **Humans approve, agents execute** — autonomy is explicit and earned with evidence.
4. **Independence** — authors never review their own work; councils for major decisions.
5. **Evidence** — claims carry command output, tests, measurements or citations.
6. **Context is a budget** — load only what the task and profile need.
7. **Runtime neutrality** — canonical files are tool-agnostic; adapters generate runtime files.
