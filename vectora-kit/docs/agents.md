# Agents and workflow

How a task moves through the AI organization: the task contract, states, review, authority, and how agents and skills are changed. The roster itself is generated: [agent catalog](catalog/agents.md) (agents, roles, tiers, fallbacks, skills) and [skill catalog](catalog/skills.md). Organization design — [structure](organization/structure.md). General rules — [autonomy levels](../../policies/autonomy-levels.md).

- **Agent** — an executable profile in `.agents/agents/<name>.md` following the [agent standard](../templates/agent.md). `npm run agents:sync` generates files for Claude Code (`.claude/agents/`) and Codex (`.codex/agents/`) for the active profile and appends the [shared preamble](../../.agents/agent-preamble.md).
- **Skill** — a method in `.agents/skills/<name>/SKILL.md` following the [skill standard](../templates/skill.md).
- **Role** — a job title; several roles can be served by one agent. A role without an agent is added to an agent's `roles` or gets a new agent per [Adding or changing an agent](#adding-or-changing-an-agent).

## Workflow

Workflows for each kind of work — [vectora-kit/workflows/](../workflows/README.md). Every workflow is built from the agent task below.

### Agent task

1. **Readiness.** The task has an owner, allowed files, an input contract and acceptance criteria ([task card](../templates/task-card.md)). Without them the agent asks a question instead of starting.
2. **Context.** The agent reads `AGENTS.md`, its skills, consults [Project Brain](../../project-brain/README.md), then the canonical documents and ADRs. Where documents are silent or contradict each other — a question for the owner with links to the lines.
3. **Plan.** A change outside the allowed files or a new decision is first agreed with the owner; the decision is recorded as an ADR ([ADR rules](../../docs/adr/README.md)); major decisions go to a [council](organization/councils.md).
4. **Isolation.** A separate branch and a separate worktree. Writing directly to `main` is forbidden.
5. **Implementation and tests.** Code and tests in the same change.
6. **Checks.** `npm run check` (pre-merge [quality gates](../../policies/quality-gates.md)).
7. **Self-check** against the skill's checks and the relevant [checklists](../checklists/README.md).
8. **PR and handoff.** The [handoff report](../templates/handoff-report.md) goes into the PR description per the [PR template](../../.github/pull_request_template.md); the next owner is assigned.
9. **Independent review** — another agent in a separate session: `code-reviewer`; for authorization, secrets, trust boundaries and invariants — `security-reviewer`; specialists by path and risk (`npm run org -- review` routes them). The author never approves their own PR.
10. **Fixes** until there are no blocking findings, then QA and documentation.
11. **Human decision** on merging and release.
12. **Knowledge capture.** Lessons, patterns and reports go to Project Brain.

### Task states

`BACKLOG → ANALYSIS → PLANNING → READY → IN_PROGRESS → IN_REVIEW → TESTING → ACCEPTANCE → APPROVED → DONE`. Additionally: `BLOCKED`, `WAITING_APPROVAL`, `CHANGES_REQUESTED`, `FAILED`, `CANCELLED`. `APPROVED` does not mean delivered. `DONE` requires evidence that the criteria are met. `BLOCKED` notifies `delivery-manager`, `CHANGES_REQUESTED` returns the task to the assignee. Tasks are tracked in GitHub Issues and Projects — agents access them via the `gh` CLI ([integrations](../integrations/README.md)).

### Changing agents and skills

A new agent is added only for a new zone of responsibility or a distinct authority (read-only review, facilitation, incident command); a technology becomes a skill, a technology choice goes to `decision-analyst` ([ADR 0009](framework/adr/0009-minimal-agent-roster.md)). `agent-engineer` or `skill-engineer` prepares the change → `npm run catalog`, `npm run agents:sync`, `npm run check` → `ai-evaluator` runs eval cases before and after → `security-reviewer` for permission changes and external skills → Engineering Council for organization-wide changes → owner's decision.

## Rules and authority

Decision rights, RACI and separation of duties — [approval matrix](../../policies/approval-matrix.md); what agents may do alone — [autonomy levels](../../policies/autonomy-levels.md); safety rules — [agent safety](../../policies/agent-safety.md).

- Restrictions are enforced by tools, not only by instructions: read-only agents (`readonly: true`) have file-editing tools disabled in Claude Code, while the shell remains for reading history and diffs. Codex does not let an agent narrow its sandbox mode, so Codex reviewers are started in read-only mode. The `.env*` restrictions are in [.claude/settings.json](../../.claude/settings.json).
- No MCP servers are connected by default ([ADR 0006](framework/adr/0006-no-default-mcp-servers.md)); agents use the `gh` CLI for GitHub. A new MCP server is connected via an ADR ([MCP integration](../integrations/mcp.md)).
- Initial run limits: no more than 3 retries of a step, delegation depth no more than 2. The limits are adjusted based on evaluation results.

## Adding or changing an agent

1. Check the [role index](catalog/agents.md#role-index): if an existing agent owns the zone, add the role or skill there instead of creating an agent.
2. The required skills exist in `.agents/skills/`; if not, write the skill first (`skill-engineering`, `npm run new -- skill <id>`).
3. `npm run new -- agent <id> --department <d> --tier extended --fallback <core agent>`; fill every section of the [agent standard](../templates/agent.md); KPIs use ids from the [metrics dictionary](organization/metrics.md).
4. Add an eval case in [vectora-kit/evals/cases/](../evals/README.md).
5. `npm run catalog` and `npm run agents:sync`; `npm run check` must pass.
