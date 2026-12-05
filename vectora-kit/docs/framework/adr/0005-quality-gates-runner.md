# 0005. Quality gates from one configuration

Status: proposed
Date: 2026-11-30
Deciders: repository owner; council: not convened (framework bootstrap — to be reviewed by the Engineering Council before acceptance)

## Context

Local checks and CI drifted in the past when each listed its own commands. The framework adds many checks (links, schemas, catalog, structure, brain, evals) and projects add their own (lint, types, tests, scans).

## Options

1. Hard-code the list in `package.json` and CI separately.
2. A single configuration file of gates by stage, run by one script locally and in CI, with manual evidence gates listed alongside.

## Decision

Option 2. `policies/quality-gates.json` lists gates with stage, kind, command and required flag; `npm run gates -- --stage <stage>` runs them; `npm run check` is the pre-merge stage; unconfigured project gates are reported as NOT CONFIGURED and fail under `--strict`.

## Consequences

Adding a gate is one JSON entry. CI calls the same command. Projects must configure their lint, format, type, test and scanning gates during setup; until then the runner shows the gap.
