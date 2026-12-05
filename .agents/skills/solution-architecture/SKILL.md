---
name: solution-architecture
description: Solution design across systems — capability mapping, build vs buy vs reuse, integration patterns (sync API, async events, batch, iPaaS), end-to-end data flows, non-functional requirements per component, C4 context and container views. Use for features spanning systems or vendors (solution design, integration, build vs buy, end-to-end design).
metadata:
  category: architecture
---

# Solution architecture

## Purpose

Design an end-to-end solution that meets a business need across systems with the least new complexity.

**Use when:** a need crosses system or organization boundaries.

**Not for:** internal module design (`clean-architecture`, `hexagonal-architecture`).

## Inputs

- Business requirements and NFRs.
- System landscape from Project Brain.

## Outputs

- Solution design (`vectora-kit/templates/technical-proposal.md`) with C4 context/container diagrams.
- Build/buy/reuse analysis.
- Integration contract list with owners.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "solution architecture"` for prior decisions, patterns and anti-patterns.
- [Technical proposal template](../../../vectora-kit/templates/technical-proposal.md)
- [ADR rules](../../../docs/adr/README.md)

## Steps

1. **Capabilities.** Map required capabilities to existing systems; mark gaps.
   Done when every capability has a home or a gap.
2. **Options.** For gaps compare build, buy, reuse with `decision-analysis`.
   Done when each gap has a recommended option.
3. **Integrate.** Choose integration style per flow (sync, async, batch) and define failure handling.
   Done when every flow has a contract, owner and failure mode.
4. **NFRs.** Allocate NFRs (latency, availability, data residency) to components.
   Done when each component has its NFR budget.

## Best practices

- Prefer async integration across ownership boundaries.
- Minimize the number of new systems.
- Draw the context diagram first.

## Common mistakes

- Designing the happy path only.
- Point-to-point integrations multiplying without a pattern.
- Ignoring vendor exit costs.

## Example

ERP invoice sync: webhook push with signed payloads and retries chosen over nightly export (latency) and iPaaS (cost); 3 contracts defined.

## Reusable prompt

```text
Apply the Solution architecture skill (.agents/skills/solution-architecture/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Map capabilities, decide build/buy/reuse for gaps, define integrations with failure modes, and allocate NFRs per component.
Return: Solution design (vectora-kit/templates/technical-proposal.md) with C4 context/container diagrams.; Build/buy/reuse analysis.; Integration contract list with owners..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
