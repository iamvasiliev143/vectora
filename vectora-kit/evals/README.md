# Evals

Reference tasks that prove agents and skills work, and keep working after changes to an agent, skill, prompt, preamble or model. Method: [`agent-evaluation`](../../.agents/skills/agent-evaluation/SKILL.md) (owner: `ai-evaluator`); product AI features use [`llm-evaluations`](../../.agents/skills/llm-evaluations/SKILL.md) and keep their eval sets with the product code.

## Layout

- [cases/](cases/README.md) — one Markdown file per reference case: a role's process, scored with a rubric.
- [agent-quality/](agent-quality/README.md) — capability suites (architecture, coding, security, product thinking): open-ended inputs with expected concepts and red flags, scored automatically by `npm run org -- evaluate quality`.
- Results and cost reports are attached to the PR that changes an agent or skill (format: the skill's [reference task and report format](../../.agents/skills/agent-evaluation/references/eval-format.md)).

## Case format

```markdown
---
id: code-reviewer-001          # unique; <agent>-NNN
agent: code-reviewer           # must exist in .agents/agents
skills: [independent-code-review]
kind: seeded-defect            # seeded-defect | golden-output | decision | refusal | process
difficulty: hard               # easy | medium | hard
---

# <id>: <title>

## Task
## Input          (synthetic data only; planted defects described for the evaluator, not shown to the agent)
## Expected
## Rubric         (scored items; pass threshold set by the owner)
```

## Commands

```bash
npm run evals                 # validate cases, print coverage (part of npm run check)
npm run evals -- --strict     # fail if a core agent has no case
npm run evals -- --json       # machine-readable coverage
```

## Rules

- Before/after comparisons use identical cases, settings and model, with several runs per case; otherwise the comparison is void.
- Rubrics are never tuned to make a change pass.
- Cases grow from real failures: every escaped defect or bad agent output becomes a case.
- Coverage is the `eval-coverage` KPI ([metrics](../docs/organization/metrics.md)); a new agent needs a case before it joins the `core` tier.
