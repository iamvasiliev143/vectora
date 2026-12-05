---
name: enterprise-architecture
description: Enterprise architecture — capability maps, technology radar (adopt/trial/assess/hold), reference architectures, standards governance, cross-repository alignment, technology lifecycle and sunset plans. Use to set technology standards or align many systems (enterprise architecture, tech radar, standards, reference architecture).
metadata:
  category: architecture
---

# Enterprise architecture

## Purpose

Keep technology choices across the organization coherent, few and intentional.

**Use when:** standard setting, radar updates, portfolio-wide alignment.

**Not for:** single-system design.

## Inputs

- ADRs across repositories, strategy, incident and cost trends.

## Outputs

- Tech radar entries, reference architectures, alignment assessments.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "enterprise architecture"` for prior decisions, patterns and anti-patterns.
- [Architecture standard](../../../vectora-kit/standards/architecture.md)
- [Tech radar](../../../project-brain/context/tech-radar.md)

## Steps

1. **Inventory.** List technologies in use per capability with owners.
   Done when inventory is complete.
2. **Assess.** Rate each on fit, risk, cost, skills; propose radar ring.
   Done when every ring change has a rationale.
3. **Standardize.** Propose standards via RFC and council.
   Done when standards are approved by humans.
4. **Sunset.** Plan migration off "hold" technologies.
   Done when each hold item has a plan or an accepted exception.

## Best practices

- Few standards, well enforced.
- Exceptions are allowed but recorded as ADRs.

## Common mistakes

- Ivory-tower standards nobody follows.
- Radar without rationale.

## Example

Three queue products in use → adopt one, hold two, migration cost estimated per service.

## Reusable prompt

```text
Apply the Enterprise architecture skill (.agents/skills/enterprise-architecture/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Inventory technologies, propose radar rings with rationale and draft the standards or sunset plans needed.
Return: Tech radar entries, reference architectures, alignment assessments..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
