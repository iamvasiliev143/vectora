# Debate and consensus

The protocol for AI debate mode and multi-agent consensus. It is used by [councils](councils.md) and by any orchestrator that needs several agents to agree. Goal: independent judgement first, honest disagreement second, a transparent tally third — and a human decision at the end.

## Why this shape

Single agents are confident and consistent with themselves, not necessarily right. Several agents briefed identically and asked in sequence tend to anchor on the first answer. The protocol counters this with **blind first positions**, **mandatory critique**, **calibrated confidence** and **recorded dissent**.

## Roles

| Role | Who | Does |
| --- | --- | --- |
| Facilitator | `council-facilitator` | Writes the brief, runs rounds, anonymizes, tallies, writes the record. Never votes. |
| Members | Council charter | Write positions, critiques and final votes in separate sessions. |
| Devil's advocate | `researcher` | Builds the strongest case against the leading option from evidence. Read-only, a member of no council; does not vote. |
| Decision owner | Human | Approves, amends or rejects the recommendation. |

## Rounds

```mermaid
sequenceDiagram
  participant F as Facilitator
  participant M as Members (separate sessions)
  participant D as Devil's advocate
  participant H as Human owner
  F->>M: Round 1 — identical brief (vectora-kit/prompts/council/brief.md)
  M-->>F: Blind positions (vectora-kit/prompts/council/position.md)
  F->>M: Round 2 — all positions, anonymized
  F->>D: Leading option
  M-->>F: Critiques (vectora-kit/prompts/council/critique.md)
  D-->>F: Counter-case
  F->>M: Round 3 — critiques + counter-case
  M-->>F: Final positions (vectora-kit/prompts/council/rebuttal.md)
  F->>F: npm run council -- tally
  F->>H: Consensus record with dissent
  H-->>F: Decision (approve / amend / reject)
```

1. **Brief.** Question, options (always including "change nothing"), criteria and weights, constraints, links to Project Brain and ADRs, deadline. Neutral wording.
2. **Round 1 — blind positions.** Each member works in its own session with only the brief and its skills. Output: a position file.
3. **Round 2 — critique.** Members see all positions anonymized and critique the ones they disagree with: the weakest assumption, the missing risk, the evidence that contradicts it. The devil's advocate attacks the leading option.
4. **Round 3 — rebuttal and final vote.** Members may change their vote or confidence and must say what changed their mind.
5. **Tally and record.** `npm run council -- tally <dir> --council <name>` applies quorum, threshold and vetoes; the facilitator writes the record.

**Debate mode without a council.** Two agents with opposing positions (for example the proposer vs `researcher` as challenger, or `software-architect` vs `security-architect`) run rounds 1–3 with two members; the facilitator presents both final cases side by side. No tally threshold applies; the output is a structured comparison for the decision owner.

## Position file format

One Markdown file per member, in one directory per session (for example `project-brain/design-notes/council-2026-11-30-order-storage/`):

```markdown
---
council: architecture
member: software-architect
round: 3
option: B
vote: conditional
confidence: 0.7
---

Rationale: …
Conditions: rebuild time measured below 10 minutes before rollout.
Risks: …
Changed my mind because: … (round 3 only)
```

- `vote`: `approve` (supports the proposal / its preferred option), `conditional` (supports if conditions are met), `reject`, `abstain`.
- `option`: the preferred option id from the brief.
- `confidence`: 0–1, calibrated per the rubric in [`decision-analysis`](../../../.agents/skills/decision-analysis/SKILL.md).

## Consensus algorithm

The [tally script](../../scripts/council.mjs) implements it; the charters are in [policies/councils.json](../../../policies/councils.json).

1. Use each member's highest-round position; abstentions do not count toward quorum.
2. **Quorum:** voting members ≥ charter quorum, otherwise outcome `NO_QUORUM`.
3. **Option preference:** for each option, the sum of confidences of members preferring it; the leading option is the highest sum.
4. **Support:** members preferring the leading option with `approve` count their confidence; `conditional` counts the same and its conditions are attached; `reject` counts 0. Support = that sum / sum of confidences of all voting members.
5. **Veto:** a `reject` from a member holding a veto in the charter yields `VETOED` regardless of support.
6. **Outcome:** support ≥ threshold → `CONSENSUS`; otherwise → `NO_CONSENSUS` with the recommendation "spike, more evidence, or human arbitration".
7. **Dissent:** every member not supporting the leading option is listed with the first line of its rationale.

Every outcome is a recommendation. The record ends with an empty "Human decision" line that only a human fills in.

## Anti-patterns

- Sharing round-1 positions before all are submitted.
- Briefs that reveal the facilitator's preference.
- Treating a large majority as permission to ignore a veto.
- Confidence 0.9+ without direct evidence in this project's context.
- Re-running the council until the preferred answer wins — a new session needs new evidence, stated in the brief.
