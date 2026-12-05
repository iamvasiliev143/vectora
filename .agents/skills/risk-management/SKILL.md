---
name: risk-management
description: Risk management — identifying risks, assumptions, issues and dependencies (RAID), likelihood × impact scoring, mitigation and contingency, owners and review dates, risk burndown, escalation thresholds. Use to build or review a RAID log or assess the risk of a plan (risk, RAID, mitigation, contingency, risk register).
metadata:
  category: delivery
---

# Risk management

## Purpose

See risks early, own them explicitly and act before they become issues.

**Use when:** project and release planning, pre-mortems, status reviews.

**Not for:** security threat modeling (`threat-modeling`).

## Inputs

- Plan, dependencies, assumptions, history of similar work.

## Outputs

- RAID log (`vectora-kit/templates/raid-log.md`) with owners and review dates.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "risk management"` for prior decisions, patterns and anti-patterns.
- [RAID log template](../../../vectora-kit/templates/raid-log.md)

## Steps

1. **Identify.** Pre-mortem: "it failed — why?"; list risks, assumptions, dependencies.
   Done when each item is specific.
2. **Score.** Likelihood and impact (low/medium/high) with reasons.
   Done when every risk is scored.
3. **Respond.** Mitigation (reduce likelihood), contingency (reduce impact), owner, trigger, review date.
   Done when high risks have both.
4. **Review.** Review at each status cycle; close, escalate or update.
   Done when no stale risk.

## Best practices

- Validate assumptions early — they are risks in disguise.
- Triggers make contingencies actionable.

## Common mistakes

- Generic risks ("scope creep") without specifics.
- Risks without owners.

## Example

Risk: IdP sandbox access may be late (medium/high). Mitigation: request now; contingency: mock IdP; trigger: no access by 10th; owner: delivery-manager.

## Reusable prompt

```text
Apply the Risk management skill (.agents/skills/risk-management/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Build a RAID log for the plan with scored risks, mitigations, contingencies, triggers, owners and review dates.
Return: RAID log (vectora-kit/templates/raid-log.md) with owners and review dates..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
