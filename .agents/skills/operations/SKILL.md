---
name: operations
description: Operations — observability (logs, metrics, traces), signals and alerts with an owner and an action, on-call runbooks, blameless incident review, backups, restore and drills, SLOs only from approved documents. Use for SRE, observability, alerts, runbook, incident review, postmortem, backup, restore drill, disaster recovery.
metadata:
  category: reliability
---

# Operations

## Purpose

This skill covers what the project ships for operations: signals, dashboards and alert rules with an owner and an action, on-call runbooks, incident reviews, requirements for backups, restore and drills. The skill writes documents and monitoring configuration as code; execution in production is done by humans.

Agents have no access to production or production secrets. An agent works from exports of logs, metrics and protocols handed to it by a human, without personal data and secrets; it sends and publishes nothing.

## Inputs

- Service design, SLOs, incidents.

## Outputs

- Alerts, runbooks (`vectora-kit/templates/runbook.md`), postmortems (`vectora-kit/templates/postmortem.md`).

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "operations runbook"` for prior decisions, patterns and lessons.
- [AGENTS.md](../../../AGENTS.md) — the "Invariants" and "Restrictions" sections.
- [vectora-kit/docs/agents.md](../../../vectora-kit/docs/agents.md#workflow) — the task workflow: fixes after an incident go the usual way.
- [ADR register](../../../docs/adr/README.md) — decisions on observability, storage, backups and deployment.
- Documents, if the project has them: SLOs and thresholds (for example `docs/operations/slo.md`), runbooks (for example `docs/runbooks/`), incident reviews (for example `docs/incidents/`), backup requirements with RPO and RTO. What is missing is created from the templates below or raised as a question for the owner.
- Templates: [../../../vectora-kit/templates/runbook.md](../../../vectora-kit/templates/runbook.md), [../../../vectora-kit/templates/postmortem.md](../../../vectora-kit/templates/postmortem.md).

## Steps

1. **Signals.** For the change, identify the affected user paths and signals: error rate, latency, resource saturation, queue length and age, success of background jobs and external calls. Logs, metrics and traces are tied together by a shared request or operation ID and the scope (tenant), without personal data.
   Done when every affected signal has a named metric or query with attributes for correlation.
2. **Alerts.** Every alert has five fields: source, threshold, owner, action, runbook link. An alert without an action is not an alert but a dashboard. Thresholds and SLOs come from an approved document; otherwise the threshold is a question for the owner.
   Done when all five fields are filled in for every alert; the threshold is taken from a document or recorded as a question.
3. **Monitoring as code.** Dashboards and alert rules are stored in the repository in the format of the chosen stack (ADR) and shipped with the release.
   Done when dashboards and rules are in the repository and every rule links to a runbook.
4. **Action on a signal.** The action is chosen from documented ones: version rollback, disabling a feature with a flag, load shedding, failover to a standby, pausing background processing. A new action with side effects — only by the owner's decision.
   Done when every action in a runbook links to the document where it is defined.
5. **Runbook.** Fill in the [template](../../../vectora-kit/templates/runbook.md): signal, check, actions, resumption, escalation. The runbook can be executed by the on-call engineer step by step without the change's author.
   Done when every section of the template is filled in and every step is verifiable.
6. **Backups and restore.** For every data store: what is backed up, how often, where the copy is stored, who has access, how it is restored. RPO and RTO values are given as a link to an approved document, never invented. Restore includes fencing the old writer, an isolated restore and reconciling data after the restore point with external systems, if any.
   Done when the restore runbook describes every step and missing RPO, RTO and procedures are recorded as questions to the owner.
7. **Drills.** Restoring from a backup and the key runbooks are verified by drills in a non-production environment; the protocol records the actual RPO and RTO and the gaps found. Until a drill is done, the runbook's status is "draft".
   Done when the drill protocol is filled in, or the runbook is marked "draft" with a planned drill.
8. **Incident review.** A review per the [template](../../../vectora-kit/templates/postmortem.md): timeline, impact, root cause, what worked, actions with owners. Blameless. Fixes go through the usual task workflow from [vectora-kit/docs/agents.md](../../../vectora-kit/docs/agents.md#workflow).
   Done when every action has an owner and a link to a task or an ADR.

## Best practices

- Every alert has an owner, runbook and action.
- Blameless reviews with evidence.

## Common mistakes

- Alerts nobody acts on.
- Runbooks never drilled.

## Example

Checkout: burn-rate alerts with runbooks; queue backlog postmortem with 4 owned actions.

## Reusable prompt

```text
Apply the operations skill (.agents/skills/operations/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Define signals and alerts with owners and runbooks, or write the blameless incident review from the provided evidence.
Cite evidence for every claim; list open questions separately.
```

## Checks

- [ ] Every new or changed signal has a metric, an alert with five fields and a runbook.
- [ ] Thresholds, SLOs, RPO and RTO are not invented: a link to a document or a question for the owner.
- [ ] The restore runbook includes fencing the old writer and reconciling data after the restore point.
- [ ] Restoring from a backup is verified by a drill, or the runbook is marked "draft".
- [ ] Logs, traces, dashboards and reviews contain no secrets, tokens or unnecessary personal data.
- [ ] Resuming after an emergency action requires an explicit decision, not just the alert disappearing.
- [ ] The agent did not access production and did not use production secrets.

## Out of scope

- Build, release, migrations and version rollback — `release-delivery`.
- Fixes after an incident — the task assignee per the `task-execution` skill.
- Performance measurements — `performance`.
- Response times, on-call rotations and escalation channels — the owner's decision and team agreements.
