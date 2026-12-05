---
name: council-deliberation
description: Councils, AI debate mode and multi-agent consensus — convening the Architecture, Engineering, Security or Release Council, blind independent positions, critique and rebuttal rounds, position files, tallying with npm run council, consensus record with dissent and confidence for human approval. Use for any decision that must not be made by a single agent (council, debate, consensus, vote, go/no-go, dissent).
metadata:
  category: governance
---

# Council deliberation

## Purpose

Make major decisions from several independent expert views, with structured disagreement and a recorded, auditable consensus that a human approves.

**Use when:** a decision is classified as major in `policies/approval-matrix.md`, or two agents disagree on something hard to reverse.

**Not for:** routine choices inside an agent's zone, or decisions already settled by an accepted ADR.

## Inputs

- Decision question, options, constraints and deadline.
- Council charter (members, quorum, threshold, vetoes).
- Relevant ADRs and Project Brain entries.

## Outputs

- Council brief.
- One position file per member.
- Tally and consensus record (`vectora-kit/templates/council-record.md`).

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "council consensus"` for prior decisions, patterns and anti-patterns.
- [Councils: charters, quorum, vetoes](../../../vectora-kit/docs/organization/councils.md)
- [Debate and consensus protocol](../../../vectora-kit/docs/organization/debate-and-consensus.md)
- [Council record template](../../../vectora-kit/templates/council-record.md)
- [Council prompts](../../../vectora-kit/prompts/council/README.md)

## Steps

1. **Frame.** Write the brief: question, options (including "change nothing"), criteria with weights, constraints, deadline. Every member gets the identical brief.
   Done when the brief is neutral — an outsider cannot tell the facilitator's preference.
2. **Round 1 — blind positions.** Each member, in a separate session, writes a position file: preferred option, vote, confidence 0–1, rationale, conditions, risks. Members do not see each other's positions.
   Done when every member has a position file or an explicit abstention.
3. **Round 2 — critique.** Members receive all positions anonymized and write the strongest critique of positions they disagree with; the devil's advocate (`researcher`, who does not vote) attacks the leading option.
   Done when every option has at least one critique.
4. **Round 3 — rebuttal and final vote.** Members may change vote and confidence, stating what changed their mind.
   Done when final position files are saved.
5. **Tally.** Run `npm run council -- tally <dir> --council <name>`: quorum, weighted support, vetoes, dissent.
   Done when the tally output is attached.
6. **Record and hand over.** Write the consensus record: recommendation, confidence, conditions, dissent verbatim, the human decision line left empty.
   Done when the record goes to the human owner and is linked from the ADR or release record.

## Best practices

- Blind first round prevents anchoring on the first speaker.
- Diversity: include at least one member whose zone is hurt by the leading option.
- Record dissent verbatim; it is the most valuable part when the decision is revisited.
- Confidence is calibrated: 0.9+ only with direct evidence.

## Common mistakes

- Members reading each other's first-round positions (groupthink).
- Counting votes without quorum.
- Ignoring a veto because the majority is large.
- Treating the council outcome as final — the human approves.

## Example

Architecture Council on event sourcing for orders: 5 members; round 1 — 2 approve, 1 conditional, 2 reject; after critique the conditional member asks for a spike; final tally support 0.58 < 0.67 threshold → "no consensus: recommend a 2-week spike"; dissent of `database-engineer` recorded on rebuild time; human approves the spike.

## Reusable prompt

```text
Apply the Council deliberation skill (.agents/skills/council-deliberation/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Frame the decision as a neutral brief, run the three rounds with the council members, tally the positions and write the consensus record with dissent.
Return: Council brief.; One position file per member.; Tally and consensus record (vectora-kit/templates/council-record.md)..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
