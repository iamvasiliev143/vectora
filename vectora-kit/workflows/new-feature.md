# Workflow: New feature

## Purpose

Take a product idea to a released, documented feature with evidence at every step.

## Trigger

An approved idea or request from the product owner; or a roadmap item entering "now".

Keywords: add, build, implement, create, feature, capability, support, enable, new, integrate, login, page, endpoint, story, epic.

## Actors

- `product-manager` — brief, PRD, stories, acceptance
- `software-architect` — technical design, ADR; contracts before parallel work
- `security-architect` — threat model and security requirements
- `privacy-specialist` — personal data map (if any)
- `delivery-manager` — task cards and dependency graph
- `software-engineer` — implementation (or backend/frontend specialists)
- `qa-engineer` — test plan and tests
- `code-reviewer` — independent review
- `security-reviewer` — security review
- `technical-writer` — documentation
- `release-manager` — release
- Human owners — approve PRD, ADR, merge and release

## Inputs

- Idea or request; product vision; Project Brain context.

## Sequence

```mermaid
flowchart LR
  S1["1. Brief and PRD with criteria"]
  subgraph P2[parallel]
    S2["2. Technical design"]
    S3["3. Threat model update"]
    S4["4. Personal data map"]
  end
  S5["5. Architecture Council if major"]
  S6["6. Agree contracts"]
  S7["7. Task cards and graph"]
  subgraph P8[parallel]
    S8["8. Implement with tests"]
    S9["9. Test plan and automated tests"]
  end
  S10["10. Independent reviews"]
  S11["11. Product acceptance"]
  subgraph P12[parallel]
    S12["12. Documentation"]
    S13["13. Lessons to Project Brain"]
  end
  S14["14. Ship via release workflow"]
  S1 --> S2
  S1 --> S3
  S1 --> S4
  S2 --> S5
  S3 --> S5
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> S8
  S7 --> S9
  S8 --> S10
  S9 --> S10
  S10 --> S11
  S11 --> S12
  S11 --> S13
  S12 --> S14
  S13 --> S14
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `product-manager` | Brief and PRD with criteria | `vectora-kit/templates/prd.md`, epic, stories | Human approves PRD |
| 2 (A) | `software-architect` | Technical design | design note / RFC | — |
| 3 (A) | `security-architect` | Threat model update | `vectora-kit/templates/threat-model.md` | — |
| 4 (A) | `privacy-specialist` | Personal data map | privacy requirements | — |
| 5 | `council-facilitator` | Architecture Council if major | council record | Human accepts ADR |
| 6 | `software-architect` | Agree contracts | committed API/event contracts | Contracts merged |
| 7 | `delivery-manager` | Task cards and graph | `vectora-kit/templates/task-card.md` | Definition of Ready |
| 8 (B) | `software-engineer` | Implement with tests | PRs + handoff reports | pre-merge gates: `npm run check` (policies/quality-gates.md) |
| 9 (B) | `qa-engineer` | Test plan and automated tests | tests, test report | — |
| 10 | `code-reviewer` + `security-reviewer` | Independent reviews | review reports | Verdict Ready / PASS |
| 11 | `product-manager` | Product acceptance | acceptance with evidence | Human merge decision — merging to `main` is never done by an agent |
| 12 (C) | `technical-writer` | Documentation | docs PR | — |
| 13 (C) | `context-engineer` | Lessons to Project Brain | brain entries | — |
| 14 | `release-manager` | Ship via release workflow | release record | Release Council + human |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Design, threat model and privacy run in parallel after the PRD (group A). Implementation and test automation run in parallel only after contracts are merged (group B); frontend and backend become separate cards with disjoint allowed files. Documentation and knowledge capture run in parallel after acceptance (group C).

## Checkpoints

- PRD approved by the product owner.
- ADR accepted (if any) — through the Architecture Council for major decisions.
- Contracts merged before group B starts.
- Every acceptance criterion has evidence before product acceptance.

## Quality gates

- pre-merge gates: `npm run check` (policies/quality-gates.md)
- independent review in fresh sessions: `code-reviewer`; `security-reviewer` when access, secrets, trust boundaries or invariants change
- Acceptance criteria coverage (`criteria-coverage`) — every criterion maps to a test or described check.
- Release gates: `npm run gates -- --stage pre-release`.

## Escalation

- Scope or criteria unclear → `product-manager`; conflicting goals → product owner.
- Design needs a new major decision → Architecture Council.
- Blocked task beyond 3 attempts → `delivery-manager` → owner.

## Outputs and artifacts

- PRD, ADR (if any), threat model update, task cards, PRs with handoff reports, review reports, test report, documentation, release record, Project Brain entries.
