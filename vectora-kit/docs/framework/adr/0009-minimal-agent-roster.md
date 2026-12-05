# 0009. Minimal agent roster: one agent per zone of responsibility, team assembly by concerns

Status: accepted
Date: 2026-12-02
Deciders: repository owner; council: not convened (framework change requested by the owner — to be reviewed by the Engineering Council before acceptance)
Refines: [0002](0002-activation-profiles.md), [0007](0007-runtime-layer.md)

## Context

[ADR 0002](0002-activation-profiles.md) limits the context cost per session with profiles, but a large roster costs elsewhere too:

- **Routing dilution.** Many agents with overlapping descriptions compete for the same words: a request to "add OAuth login via GitHub" is pulled towards a CI agent by the word "GitHub" instead of the security agents the task needs.
- **Duplication.** An agent per technology or per decision area runs one and the same process (the `decision-analysis` skill) over different option lists, and security and architecture roles overlap in the same way, although the methods already live in skills.
- **Maintenance.** Every agent carries KPIs, prompt templates, eval coverage and references in workflows, councils and profiles.
- **Languages.** Routing terms are English, so a request in Russian (`"Добавь OAuth через GitHub"`) needs a way to reach the same workflow and team.

The product goal of Vectora is context, orchestration and memory, not the number of agents. A user describes a task; the system assembles the team.

## Options

1. **An agent per technology and decision area; tune descriptions and profiles.** Duplication and routing noise stay, and every new technology asks for a new agent.
2. **One agent per zone of responsibility; technologies in skills; the router assembles the team by zones (concerns).** Fewer, clearer agents.
3. **Generate agents on the fly per task.** No fixed roster, but nothing is reviewable, evaluable or stable between sessions, and it needs a model-calling runtime that [ADR 0007](0007-runtime-layer.md) deliberately avoided.

## Decision

Option 2.

**Rules for the roster**

- An agent exists only for a distinct **zone of responsibility** with its own outputs and KPIs, or for a distinct **authority**: read-only independent review, council facilitation, incident command.
- A **technology is a skill**, not an agent (`postgresql`, `kafka`, `react`, `oauth-oidc`, …). An engineer agent loads the skills of the stack it works on.
- Technology choices of every kind go to one read-only `decision-analyst`; the decision area and its starting options are a table in that agent, the area's specifics come from skills.
- **Orchestration is not an agent.** The main session routes with the `orchestration` skill and the deterministic runtime; an "orchestrator" agent would add a model call and context without adding authority.
- **Context is a zone.** `context-engineer` owns Project Brain, the project part of `AGENTS.md`, context packs and their token budgets, summaries.

**Roster: 37 agents**, 20 of them in the `core` profile ([agent catalog](../../catalog/agents.md)). Each agent owns the roles, skills, trigger keywords, scope and KPIs of its zone.

**Team assembly.** [policies/team-routing.json](../../../../policies/team-routing.json) holds:

- a **lexicon**: word stems of other languages → English routing terms (Russian first), matched by prefix after normalization;
- **concerns**: zones of responsibility (security, privacy, data, API, frontend, mobile, performance, reliability, testing, supply chain, observability, cost, infrastructure, cloud, AI, decision, research, documentation, release), each with terms and the specialists it adds. A term matches only as a whole word or phrase of the request.

`npm run org -- route` returns the **team**: the workflow's actors in sequence order, then the specialists of the concerns the request touches, each resolved to the active profile, one entry per assignee; agents with no assignee in the profile are reported as unresolved. With no matching workflow the team comes from the concerns alone. `npm run org -- start` stores the specialists outside the plan with the run, and every dispatched card lists them: editing agents to consult, read-only agents as the reviewers to come — never as authors. Word similarity to agent descriptions remains as a hint ("related agents"), not as the team.

## Consequences

- Fewer agents to choose from, maintain and evaluate; councils have fewer, non-overlapping members ([councils.json](../../../../policies/councils.json)).
- Agents are broad: their descriptions and skill lists cover a whole zone. Read-only work inside an editing agent's zone stays read-only: root cause analysis, FMEA and pre-mortems in `sre` produce reports only and are reviewed by `code-reviewer`; the devil's advocate in councils is `researcher`, which is read-only and votes in no council. An independent reviewer that would fall back to an editing agent is covered by `code-reviewer` instead. If a zone proves to need its own agent (measured by evals or review findings, not by intuition), it is added through an ADR with that evidence.
- Routing stays lexical and deterministic ([ADR 0007](0007-runtime-layer.md)). The lexicon covers frequent words, not the whole language; a missed request still falls back to `--workflow <id>` and to the orchestrating session's judgement. Changes to `team-routing.json` are an Engineering Council decision; the security concern also needs the Security Council.
- Measuring: context cost per profile (`ai-evaluator`), and routing regressions as tests (`scripts/tests/runtime.test.mjs`: English and Russian routes, the OAuth team, and requests that must not pull a zone in).
