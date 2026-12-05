# Runtime

The execution layer of the organization: it turns a task into routed, planned, context-loaded, tracked, reviewed and evaluated work. It is deterministic and has no dependencies. The LLM work itself (reasoning, editing, tool calls) runs in Claude Code or Codex sessions, and the runtime prepares and tracks it ([ADR 0007](../docs/framework/adr/0007-runtime-layer.md)).

```mermaid
flowchart LR
  T[Task] --> R[router<br/>workflow · lead · agents]
  R --> P[task-planner<br/>steps · stages · assignees]
  P --> E[executor<br/>run state · next · dispatch]
  E --> M[memory-loader<br/>context pack · skill selection]
  M --> A[Agent session<br/>Claude Code / Codex<br/>tool execution]
  A --> H[handoff report]
  H --> V[evaluator<br/>handoff check · rubric scoring]
  V --> W[reviewer<br/>reviewers by changed files]
  W --> G{human gate?}
  G -->|approve| E
```

| Module | Does | Source of rules |
| --- | --- | --- |
| [router.mjs](router.mjs) | Request → workflow (by purpose, trigger, `Keywords`), lead agent (first actor of the workflow) and **team**: the workflow's actors plus the specialists of the concerns (zones of responsibility) the request touches; requests in other languages are expanded with the lexicon first; resolves each agent to the active profile or its fallback | `vectora-kit/workflows/*.md`, agent frontmatter, [.agents/org.config.json](../../.agents/org.config.json), [policies/team-routing.json](../../policies/team-routing.json) |
| [task-planner.mjs](task-planner.mjs) | Workflow "Sequence" table → steps with assignees, parallel stages, human gates; task card drafts | `vectora-kit/workflows/*.md`, [vectora-kit/templates/task-card.md](../templates/task-card.md) |
| [memory-loader.mjs](memory-loader.mjs) | Context pack in preamble order (AGENTS.md → profile → preamble → skills → Project Brain) within a token budget; skill selection by relevance to the task | [agent preamble](../../.agents/agent-preamble.md), [Project Brain](../../project-brain/README.md) |
| [executor.mjs](executor.mjs) | Run state in `.runs/<id>/run.json` (gitignored): runnable steps, dispatch (card + context + delegation instructions in `step-N.md`), completion, approvals, retries (max 3, then `blocked`) | [autonomy levels](../../policies/autonomy-levels.md) |
| [reviewer.mjs](reviewer.mjs) | Changed files → independent reviewers, merged per actual session | [policies/review-routing.json](../../policies/review-routing.json) |
| [evaluator.mjs](evaluator.mjs) | Handoff completeness and coverage of task-card criteria; scoring eval results against a case rubric | [handoff template](../templates/handoff-report.md), [evals](../evals/README.md) |
| [cli.mjs](cli.mjs) | `npm run org -- …` | — |

## Commands

```bash
npm run org -- route "checkout is down, 500 errors"           # workflow, lead, team, related agents
npm run org -- route "Добавь OAuth через GitHub"              # other languages go through the lexicon
npm run org -- start "fix: discount rounding is wrong"         # route + plan + start a run
npm run org -- plan new-feature "team invitations" --run       # or plan a chosen workflow
npm run org -- next <run-id>                                   # what can run now (parallel steps together)
npm run org -- dispatch <run-id> <step>                        # card + context pack + delegation → .runs/<id>/step-N.md
npm run org -- complete <run-id> <step> --handoff report.md    # validated handoff; human-gated steps then wait
npm run org -- approve <run-id> <step>                         # a human records the gate decision
npm run org -- fail <run-id> <step> --reason "…"               # retry; after 3 attempts → blocked, escalate
npm run org -- status <run-id>
npm run org -- context backend-engineer "idempotent webhooks"  # context pack and chosen skills
npm run org -- review --base main                              # reviewers for the branch's changed files
npm run org -- evaluate handoff report.md --card card.md       # handoff completeness and criteria coverage
npm run org -- evaluate case vectora-kit/evals/cases/<id>.md result.md     # rubric score of an eval result
npm run org -- evaluate quality vectora-kit/evals/agent-quality/architecture.md ARCH-001 answer.md   # concept coverage
```

Every command accepts `--json`; `--profile <name>` overrides the active profile; `--dir <path>` stores runs elsewhere.

## Typical session

1. The human states the task; the main session runs `npm run org -- start "<task>"` and checks the plan with the human. Specialists of the zones the task touches that are not actors of the workflow are listed under the plan and on every dispatched card.
2. For each step from `next`, `dispatch` writes `step-N.md`. The main session starts the named subagent (Claude Code) or agent (Codex) with that file. Steps in the same stage run in parallel sessions.
3. The agent finishes with a handoff report; `complete` validates it. Steps whose gate needs a human stop at `waiting_approval` until a human runs `approve`.
4. Before merge: `review` names the reviewers, each in a fresh session. Eval runs are scored with `evaluate case`.

## Boundaries

- The runtime never calls model APIs, never merges, deploys or touches production, and never reads `.env*`.
- Run state is local (`.runs/`, not in git). Durable outcomes go to the tracker, PRs and Project Brain.
- Routing and skill selection are lexical heuristics. The orchestrating session confirms the plan with the human, and the runtime does not decide alone.
