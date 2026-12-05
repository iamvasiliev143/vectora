---
name: cloud-security
description: Cloud security posture — CIS benchmarks, misconfiguration detection, public exposure, encryption and KMS, audit logging, guardrails (SCPs, policies), network exposure, workload identity, cloud incident readiness. Use to assess or harden cloud environments (cloud security, CSPM, guardrails, KMS, public exposure).
metadata:
  category: security
---

# Cloud security

## Purpose

Keep cloud environments secure by default with preventive guardrails.

**Use when:** posture reviews and guardrail design.

**Not for:** application code review.

## Inputs

- Cloud configs, IaC, posture scans.

## Outputs

- Posture report, guardrail and IaC fixes.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "cloud security"` for prior decisions, patterns and anti-patterns.
- [Security standard](../../../vectora-kit/standards/security.md)

## Steps

1. **Assess.** Scan against CIS; list public exposures.
   Done when findings ranked.
2. **Prevent.** Guardrails: deny public storage, enforce encryption, region limits.
   Done when recurrence prevented.
3. **Detect.** Audit logs centralized and immutable; alerts on risky changes.
   Done when detection exists.
4. **Respond.** Cloud incident runbooks and access.
   Done when runbooks linked.

## Best practices

- Prevent with policy, detect with alerts.
- Separate security tooling account.

## Common mistakes

- Fixing findings by hand without IaC.
- Audit logs in the same account as workloads only.

## Example

SCP denying public S3 ACLs; CloudTrail org trail to a locked bucket; alert on IAM policy changes.

## Reusable prompt

```text
Apply the Cloud security skill (.agents/skills/cloud-security/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Assess the cloud posture and propose guardrails, detection and fixes through IaC.
Return: Posture report, guardrail and IaC fixes..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
