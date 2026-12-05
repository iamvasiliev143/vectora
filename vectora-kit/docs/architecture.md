# Framework architecture

How this repository works as an operating system for AI-native software engineering: its layers, the data flow from canonical sources to running agents, the repository layout, and the extension points. Decisions behind it: [ADR 0001–0005](../../docs/adr/README.md).

## Layers

```mermaid
flowchart TB
  subgraph Governance["Governance — humans decide"]
    POL["policies/<br/>autonomy · approvals · gates · councils · safety"]
    CNC["Councils + debate protocol<br/>vectora-kit/docs/organization/"]
  end
  subgraph Organization["Organization — who"]
    AG[".agents/agents/<br/>37 agents · zones · KPIs"]
    PRE[".agents/agent-preamble.md<br/>shared operating rules"]
    CFG[".agents/org.config.json<br/>departments · profiles"]
  end
  subgraph Methods["Methods — how"]
    SK[".agents/skills/<br/>133 skills"]
    WF["vectora-kit/workflows/"]
    PB["vectora-kit/playbooks/"]
    TPL["vectora-kit/templates/ · vectora-kit/checklists/ · vectora-kit/standards/ · vectora-kit/prompts/"]
  end
  subgraph Memory["Memory — what we know"]
    BR["project-brain/<br/>context · patterns · lessons · incidents · reports · releases"]
    DOCS["docs/ — ADRs · RFCs · glossary · catalog"]
  end
  subgraph Tooling["Tooling — enforcement"]
    SCR["vectora-kit/scripts/<br/>sync · catalog · brain · council · gates · evals · validate"]
    EV["vectora-kit/evals/"]
  end
  Governance --> Organization --> Methods
  Organization -.consults.-> Memory
  Tooling -.validates.-> Organization & Methods & Memory
```

| Layer | Question it answers | Canonical location |
| --- | --- | --- |
| Governance | Who may decide and approve what? What must every change pass? | [policies/](../../policies/README.md), [vectora-kit/docs/organization/](organization/structure.md) |
| Organization | Which agent owns which zone, with which skills, KPIs and fallbacks? | [.agents/agents/](catalog/agents.md), [.agents/org.config.json](../../.agents/org.config.json) |
| Methods | How is each kind of work done, step by step? | [skills](catalog/skills.md), [workflows](../workflows/README.md), [playbooks](../playbooks/README.md), [templates](../templates/README.md), [checklists](../checklists/README.md), [standards](../standards/README.md), [prompts](../prompts/README.md) |
| Memory | What did we decide and learn? | [project-brain/](../../project-brain/README.md), [ADRs](../../docs/adr/README.md), [RFCs](../../docs/rfc/README.md), [glossary](../../docs/glossary.md) |
| Runtime | How does a task move: routing, planning, context, run state, review, evaluation? | [vectora-kit/runtime/](../runtime/README.md) |
| Distribution | How does the framework get into a project and stay updated without overwriting it? | [installation](installation.md), `vectora-kit.yml`, `vectora-kit/lock.json` |
| Tooling | How is consistency enforced automatically? | [vectora-kit/scripts/](../scripts/README.md), [vectora-kit/evals/](../evals/README.md) |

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
  A --> CAT["npm run catalog → vectora-kit/docs/catalog/"]
  K --> CAT
```

- **Validation covers everything; generation covers the active profile.** `agents:check` validates all agents and skills regardless of profile ([ADR 0002](framework/adr/0002-activation-profiles.md)).
- **Generated files are never edited or committed** except the catalog, which is committed and checked for freshness so the roster is readable on GitHub.

## Repository layout

The framework source keeps every folder at the repository root. In an installed project the folders Vectora Kit owns are placed under `vectora-kit/`; `.agents/`, `project-brain/`, `policies/` and the project's `docs/` stay at the root ([ADR 0016](framework/adr/0016-framework-folders-in-vectora-kit.md)). The paths below are the ones of this repository.

| Path | Purpose | README |
| --- | --- | --- |
| `AGENTS.md`, `CLAUDE.md` | Entry point for every agent: project part plus the Vectora Kit block | — |
| `vectora-kit.yml`, `vectora-kit/lock.json` | Project configuration; installed framework version and file hashes | [installation](installation.md) |
| `.agents/agents/` | Canonical agents (schema: [vectora-kit/templates/agent.md](../templates/agent.md)) | [catalog](catalog/agents.md) |
| `.agents/skills/` | Canonical skills (schema: [vectora-kit/templates/skill.md](../templates/skill.md)) | [catalog](catalog/skills.md) |
| `.agents/agent-preamble.md`, `.agents/org.config.json` | Shared agent rules; departments, categories, profiles | — |
| `docs/` | Framework and product documentation, ADRs, RFCs, organization, generated catalog | [docs/README.md](../../docs/README.md) |
| `policies/` | Autonomy, approvals, gates, councils, safety, data, models | [README](../../policies/README.md) |
| `vectora-kit/workflows/` | Multi-agent processes | [README](../workflows/README.md) |
| `vectora-kit/playbooks/` | Incident and operational playbooks | [README](../playbooks/README.md) |
| `vectora-kit/templates/` | One template per artifact | [README](../templates/README.md) |
| `vectora-kit/checklists/` | Evidence checklists for gates | [README](../checklists/README.md) |
| `vectora-kit/standards/` | Engineering standards | [README](../standards/README.md) |
| `vectora-kit/prompts/` | Orchestration, council, review and brain prompts | [README](../prompts/README.md) |
| `project-brain/` | Persistent project knowledge | [README](../../project-brain/README.md) |
| `vectora-kit/evals/` | Reference cases for agents and skills | [README](../evals/README.md) |
| `examples/` | Worked end-to-end examples | [README](https://github.com/vectora-os/kit/tree/main/examples) |
| `vectora-kit/integrations/` | Runtimes, GitHub, CI, Notion, MCP | [README](../integrations/README.md) |
| `vectora-kit/runtime/` | Router, task planner, memory loader, executor, reviewer, evaluator | [README](../runtime/README.md) |
| `vectora-kit/scripts/` | Zero-dependency tooling and its tests | [README](../scripts/README.md) |

Consolidations made on purpose: knowledge lives in `project-brain/` (no separate `knowledge/`); RFCs and ADRs live under `docs/` (the ADR checker enforces numbering there); framework architecture lives in this document (no separate `architecture/`); all tooling lives in `vectora-kit/scripts/` (no separate `tools/`); role-specific prompts live in agents and skills, only orchestration prompts in `vectora-kit/prompts/`.

## Extension points

| To add | Do | Validated by |
| --- | --- | --- |
| An agent | `npm run new -- agent <id>`; fill the sections; `npm run catalog && npm run agents:sync` | `agents:check`, `catalog:check` |
| A skill | `npm run new -- skill <id>`; attach to an agent | `agents:check` |
| A department, category or profile | Edit `.agents/org.config.json` | `agents:check` |
| A workflow, playbook, checklist, standard | Copy an existing one; link it from the directory README | `check:framework` |
| A quality gate | Add to `policies/quality-gates.json` | `gates` |
| A council or charter change | Edit `policies/councils.json` + `vectora-kit/docs/organization/councils.md` | council tests |
| A knowledge type | Add to `project-brain/brain.config.json` | `brain -- check` |
| Cross-repository knowledge | Add a path to `externalSources` | `brain -- query` |
| An eval case | `vectora-kit/evals/cases/<agent>-NNN.md` | `evals` |
| A metric | Add a row to [metrics](organization/metrics.md) | `agents:check` (KPI ids) |

## Design principles

1. **Single source of truth** — every fact, rule and template has one home; everything else links.
2. **Schema over convention** — every artifact type has a schema enforced by a zero-dependency script.
3. **Humans approve, agents execute** — autonomy is explicit and earned with evidence.
4. **Independence** — authors never review their own work; councils for major decisions.
5. **Evidence** — claims carry command output, tests, measurements or citations.
6. **Context is a budget** — load only what the task and profile need.
7. **Runtime neutrality** — canonical files are tool-agnostic; adapters generate runtime files.
