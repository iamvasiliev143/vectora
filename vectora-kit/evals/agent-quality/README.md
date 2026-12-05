# Agent quality suites

Capability scenarios that tell an engineering organization apart from a prompt collection: a realistic open-ended request and the concepts a strong answer must contain. They complement the [reference cases](../cases/README.md): cases test a role's process with a rubric; suites test domain judgement across agents.

| Suite | Measures | Main agents |
| --- | --- | --- |
| [Architecture](architecture.md) | System design judgement: consistency, failure, scale, operability | `software-architect`, `database-engineer` |
| [Coding](coding.md) | Implementation judgement: correctness, concurrency, tests, safety | `software-engineer`, `backend-engineer`, `frontend-engineer` |
| [Security](security.md) | Threat awareness and secure defaults | `security-architect`, `security-reviewer` |
| [Product thinking](product-thinking.md) | Problem framing, measurable outcomes, scope, risk | `product-manager` |

## Scenario format

```markdown
## ARCH-001: Payment system

**Agents:** `software-architect`
**Input:** Design a payment system for …

**Expected:**
- idempotency | idempotency key | idempotent      ← one concept; "|" separates accepted phrasings
- ledger | double-entry

**Red flags:**
- store amounts as float | floating-point amounts  ← a specific wrong claim, not a topic
```

## Scoring

```bash
npm run org -- evaluate quality vectora-kit/evals/agent-quality/architecture.md ARCH-001 answer.md
```

Score = concepts found − red flags found (not below 0), out of the number of concepts. A concept is found when any phrasing appears in the answer (case-insensitive). This is a **coverage** signal: mentioning a concept does not prove it is applied correctly, so a reviewer or `ai-evaluator` judges correctness with the case rubric. Red flags are phrased as concrete wrong claims, so that "never store money as float" is not penalized.

## Running a suite

1. Give the agent only the **Input** (fresh session, no hints from **Expected**).
2. Save the answer; score it; repeat 3 runs per scenario and report the mean and spread.
3. Compare before/after an agent, skill, prompt or model change on identical settings ([agent-evaluation](../../../.agents/skills/agent-evaluation/SKILL.md)).

## Regression thresholds

Set by the owner on 2026-12-02. A before/after comparison at 3 runs per scenario passes when:

- the overall mean after is not lower than the overall mean before by more than 0.05;
- no scenario mean drops by more than 0.15;
- no run states a red flag.

At 3 runs, a scenario's mean moves by about 0.1 between runs of an unchanged agent, so smaller per-scenario differences are noise.

`npm run evals` validates every suite: ids unique, agents exist, at least three expected concepts.
