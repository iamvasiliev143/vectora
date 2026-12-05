# Workflow: Architecture change

## Purpose

Make a significant structural or technology decision collectively and record it.

## Trigger

A design needs a new decision: storage, boundaries, integration, new technology or service, data ownership.

Keywords: architecture, redesign, choose, should we use, vs, versus, or, which one, alternatives, trade-offs, compare options, technology, database, queue, framework, service boundaries, adr, rfc, decision, replace, refactor, refactoring, restructure, modularize, technical debt.

## Actors

- `software-architect` — RFC and ADR author
- `decision-analyst` — options compared in a decision record
- `council-facilitator` — council session
- `sre` — pre-mortem and FMEA; operability impact
- `researcher` — facts; devil's advocate in the council (does not vote)
- `security-architect` — security impact, veto
- `technical-writer` — diagrams
- Human owners — architecture owner accepts the ADR

## Inputs

- Problem statement, constraints, NFRs, Project Brain (ADRs, radar, patterns).

## Sequence

```mermaid
flowchart LR
  S1["1. RFC with options"]
  subgraph P2[parallel]
    S2["2. External facts"]
    S3["3. Decision analysis"]
    S4["4. Pre-mortem / FMEA"]
  end
  S5["5. Architecture Council rounds"]
  S6["6. Consensus record"]
  S7["7. ADR accepted"]
  subgraph P8[parallel]
    S8["8. Update diagrams and overview"]
    S9["9. Plan implementation"]
  end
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
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `software-architect` | RFC with options | `vectora-kit/templates/rfc.md` | — |
| 2 (A) | `researcher` | External facts | research report | — |
| 3 (A) | `decision-analyst` | Decision analysis | `vectora-kit/templates/decision-record.md` | — |
| 4 (A) | `sre` | Pre-mortem / FMEA | top risks | — |
| 5 | `council-facilitator` | Architecture Council rounds | positions + tally | Quorum, no veto |
| 6 | `council-facilitator` | Consensus record | `vectora-kit/templates/council-record.md` | Human architecture owner decides |
| 7 | `software-architect` | ADR accepted | `vectora-kit/templates/adr.md` | — |
| 8 (B) | `technical-writer` | Update diagrams and overview | architecture overview | — |
| 9 (B) | `delivery-manager` | Plan implementation | task cards | — |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Research, decision analysis and pre-mortem run in parallel (group A); council members write round-1 positions in parallel and blind. Diagrams and planning run in parallel after acceptance (group B).

## Checkpoints

- RFC includes "change nothing".
- Council record has dissent recorded.
- ADR status `accepted` is set only by a human.

## Quality gates

- `vectora-kit/checklists/architecture-review.md` before the council.
- ADR numbering and index (`npm run check:docs`).

## Escalation

- No quorum or deadlock → the human architecture owner decides.
- Veto → human owner with the veto rationale.

## Outputs and artifacts

- RFC, decision record, council record, ADR, updated architecture overview, task cards.
