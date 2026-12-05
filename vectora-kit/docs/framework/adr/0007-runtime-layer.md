# 0007. Runtime layer: deterministic orchestration, LLM execution in agent runtimes

Status: proposed
Date: 2026-11-30
Deciders: repository owner; council: not convened (to be reviewed by the Architecture Council before acceptance)

## Context

Agents were described as roles only: routing, context loading, planning, run state, reviewer selection and evaluation lived in prose (skills and workflows) and depended on the orchestrating session following them. Work needs an explicit path: task → router → agent → skill selection → tool execution → review → evaluation, with state that survives long tasks and human gates.

## Options

1. Keep orchestration in prose — no code, but nothing is reproducible or checkable.
2. A full in-repo runtime that calls model APIs (SDK, API keys, tool execution sandbox) — end-to-end automation, but new dependencies, secrets, cost and a second agent runtime next to Claude Code and Codex.
3. A deterministic, zero-dependency runtime for everything around the model (router, task planner, memory loader with skill selection, executor state, reviewer selection, evaluator) that hands each step to Claude Code or Codex sessions with a prepared card, context pack and delegation.

## Decision

Option 3. Modules in `runtime/`, CLI `npm run org`, run state in `.runs/` (gitignored), reviewer routing in `policies/review-routing.json`, routing keywords in each workflow's Trigger section. Human-gated steps stop at `waiting_approval`; retries are capped at 3 per the agent preamble.

## Consequences

Plans, context packs, run progress, reviewer choice and eval scores become reproducible and testable. Routing is lexical and is confirmed by the orchestrating session with the human. Moving to option 2 later (for example, a headless runner that starts agent sessions automatically) reuses these modules and needs its own ADR covering dependencies, keys and cost.
