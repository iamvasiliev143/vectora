---
name: azure
description: Azure — Azure services and well-architected practices: account/subscription structure, IAM, networking, compute (Functions, Container Apps, AKS), managed data services, encryption and key management, logging and audit, cost controls, infrastructure as code. Use for Azure design and implementation (Azure, cloud, IAM, VPC, managed services).
metadata:
  category: cloud
---

# Azure

## Purpose

Use Azure securely, reliably and cost-effectively through code.

**Use when:** designing or changing Azure resources.

**Not for:** cloud provider choice (`decision-analyst`).

## Inputs

- Cloud architecture, NFRs, cost targets.

## Outputs

- IaC changes, IAM policies, architecture notes.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "azure"` for prior decisions, patterns and anti-patterns.
- [Security standard](../../../vectora-kit/standards/security.md)

## Steps

1. **Structure.** Separate environments by account/subscription/project with guardrails.
   Done when blast radius is bounded.
2. **Identity.** Workload identities and least-privilege roles; no long-lived keys.
   Done when policies reviewed with effective-permission analysis.
3. **Data.** Encryption at rest with managed keys, private endpoints, backups.
   Done when no public data stores.
4. **Operate.** Audit logging, tagging, budgets and alerts.
   Done when cost and audit are visible.

## Best practices

- Follow the provider's Well-Architected pillars.
- Prefer managed services when they meet requirements.
- Tag every resource with owner and cost center.

## Common mistakes

- Admin permissions for workloads.
- Resources created by hand outside IaC.
- Single-region assumptions without stated RTO.

## Example

Azure: queue with dead-letter, encrypted with a managed key, accessed by one workload identity, created via Terraform with tags and a budget alert.

## Reusable prompt

```text
Apply the Azure skill (.agents/skills/azure/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Design or review the Azure resources for structure, identity, data protection, logging and cost.
Return: IaC changes, IAM policies, architecture notes..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
