# 0002. Activation profiles and fallback agents

Status: proposed
Date: 2026-11-30
Deciders: repository owner; council: not convened (framework bootstrap — to be reviewed by the Engineering Council before acceptance)

## Context

Every agent and skill description loaded into a runtime consumes context in every session. With dozens of agents and more than a hundred skills the descriptions alone cost tens of thousands of tokens and dilute routing. Most projects need a subset.

## Options

1. Load everything — maximal coverage, highest cost, worse routing.
2. Keep only a small organization — cheap, but loses specialists the project may need.
3. Validate everything, but generate and link only an active profile; every specialist names a core fallback.

## Decision

Option 3. `.agents/org.config.json` defines profiles by tier, department and explicit agents; the default `core` profile activates one generalist per zone; `full` activates all. `npm run agents:sync` and `npm run skills:link` honour `--profile` and `AI_ORG_PROFILE`. Every `extended` agent must name a `core` fallback that covers its zone when it is inactive. Orchestration skills are always linked.

## Consequences

Projects choose their profile once and switch per run when needed. Workflows may name specialists; the orchestrator uses fallbacks in smaller profiles. Context cost per profile can be measured and compared by `ai-evaluator`.
