# Templates

Every artifact the organization produces has one template here; skills and agents link to these files instead of carrying their own copies. Copy the fenced block, fill in every field, write "not applicable — <reason>" instead of deleting a field.

| Template | Produced by | Used in |
| --- | --- | --- |
| [ADR](adr.md) | `software-architect` | architecture-change workflow, `docs/adr/` |
| [RFC and review against ADRs](rfc.md) | `software-architect`, `code-reviewer` | architecture-change workflow |
| [Decision record](decision-record.md) | decision agents, `software-architect` | `decision-analysis` skill |
| [Council record](council-record.md) | `council-facilitator` | councils |
| [Technical proposal](technical-proposal.md) | architects, `software-architect` | feature and solution design |
| [Migration plan](migration-plan.md) | `software-architect`, `cloud-engineer` | migration workflows |
| [Architecture review](architecture-review.md) | `code-reviewer` | reviews |
| [Brief and PRD](prd.md) | `product-manager` | new-feature workflow |
| [Epic](epic.md) | `product-manager` | backlog |
| [User story](user-story.md) | `product-manager` | backlog |
| [Task card and dependency graph](task-card.md) | `delivery-manager` | every task |
| [Status report](status-report.md) | `delivery-manager` | reporting |
| [RAID log](raid-log.md) | `delivery-manager` | risk management |
| [Handoff report](handoff-report.md) | every agent | every handoff, PR description |
| [Code review report](code-review-report.md) | `code-reviewer` | reviews |
| [Security report](security-report.md) | `security-reviewer` | security reviews |
| [Threat model](threat-model.md) | `security-architect` | design |
| [Test plan](test-plan.md) | `qa-engineer` | testing |
| [Performance report](performance-report.md) | `performance-engineer` | performance work |
| [Research report](research-report.md) | `researcher` | research workflow |
| [Incident report](incident-report.md) | `incident-commander` | live incidents |
| [Postmortem](postmortem.md) | `sre` | after incidents |
| [Runbook](runbook.md) | `sre` | operations |
| [Release record](release-record.md) | `release-manager`, `devops-engineer` | releases |
| [Release notes](release-notes.md) | `release-manager` | releases |
| [Checklist](checklist.md) | anyone adding a checklist | `vectora-kit/checklists/` |
| [Agent](agent.md) | `agent-engineer` | `.agents/agents/`, `npm run new -- agent` |
| [Skill](skill.md) | `skill-engineer` | `.agents/skills/`, `npm run new -- skill` |
