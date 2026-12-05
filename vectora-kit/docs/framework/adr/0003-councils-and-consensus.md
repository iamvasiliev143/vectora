# 0003. Councils and multi-agent consensus for major decisions

Status: proposed
Date: 2026-11-30
Deciders: repository owner; council: not convened (framework bootstrap — to be reviewed by the Engineering Council before acceptance)

## Context

A single agent can make confident but poorly-considered decisions; sequential multi-agent discussion anchors on the first answer. Major decisions (architecture, engineering-wide standards, security trust boundaries, releases) need diverse, independent judgement and an auditable record, while final approval stays with humans.

## Options

1. Single agent with a human check — fast, single point of view.
2. Free-form multi-agent discussion — diverse, but anchoring and no auditable outcome.
3. Councils with charters, blind first positions, critique and rebuttal rounds, a deterministic tally (quorum, threshold, vetoes) and recorded dissent; human approval.

## Decision

Option 3. Charters in `policies/councils.json`, protocol in `docs/organization/debate-and-consensus.md`, method in the `council-deliberation` skill, facilitation by the read-only `council-facilitator`, tally by `npm run council -- tally`. The approval matrix defines which decisions are major.

## Consequences

Major decisions take longer but are reviewable; dissent is preserved for future revisits. Charter changes require an Engineering Council decision. The tally is deterministic and tested; the human decision line is never filled by an agent.
