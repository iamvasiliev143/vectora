# Workflow: Spike

## Purpose

Reduce uncertainty with a time-boxed, throwaway experiment that ends in a decision.

## Trigger

A question that blocks design or estimation and cannot be answered from documents.

Keywords: spike, prototype, experiment, feasibility, proof of concept, unknown, try, evaluate approach.

## Actors

- `software-architect` — frames and owns the spike; turns results into a decision
- `software-engineer` — builds the experiment
- `researcher` — external facts
- Human owners — approve time box

## Inputs

- Question, exit criteria, time box approved by the owner.

## Sequence

```mermaid
flowchart LR
  S1["1. Frame question and exit criteria"]
  subgraph P2[parallel]
    S2["2. Gather prior art"]
    S3["3. Build throwaway prototype"]
  end
  S4["4. Spike report"]
  S5["5. Decision or RFC"]
  S1 --> S2
  S1 --> S3
  S2 --> S4
  S3 --> S4
  S4 --> S5
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `software-architect` | Frame question and exit criteria | spike card | Time box approved |
| 2 (A) | `researcher` | Gather prior art | research notes | — |
| 3 (A) | `software-engineer` | Build throwaway prototype | branch + measurements | — |
| 4 | `software-architect` | Spike report | findings vs exit criteria | — |
| 5 | `software-architect` | Decision or RFC | decision record / RFC | Owner decision |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Research and prototyping run in parallel (group A).

## Checkpoints

- Time box respected; the report says what was not learned.

## Quality gates

- Prototype code is not merged unless an ADR says otherwise.
- Measurements follow the `performance` skill when speed is the question.

## Escalation

- Time box exceeded → owner decides to extend or stop.

## Outputs and artifacts

- Spike report, decision record or RFC, design note in Project Brain.
