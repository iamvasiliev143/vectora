# Approval matrix

Who decides what. "Major" decisions go to a [council](../vectora-kit/docs/organization/councils.md) for a recommendation; the human approver decides.

## Decision classes

| Decision | Prepared by | Council | Approved by |
| --- | --- | --- | --- |
| Product vision, strategy, roadmap commitments | `product-manager` | — | Product owner |
| Backlog order within committed scope | `product-manager` | — | Product owner (may delegate) |
| Feature design within accepted architecture | `software-architect` | — | Reviewed by `code-reviewer` |
| **Major architecture**: storage, service boundaries, integration style, new infrastructure or external service, data ownership, anything hard to reverse | `software-architect` + decision agent | Architecture | Architecture owner |
| Minor, reversible architecture inside one module | `software-architect` | Optional lightweight | Architecture owner (via ADR review) |
| New dependency | `software-engineer` / implementer | — | Architecture owner via ADR, after `security-reviewer` |
| Engineering standards, quality gates, tooling for everyone | `software-architect` | Engineering | Head of engineering |
| Agents, skills, profiles, autonomy changes | `agent-engineer`, `skill-engineer` | Engineering (+ Security for permissions) | Head of engineering |
| Trust boundaries, authn/authz model, MCP servers, external skills, security exceptions, residual risk ≥ medium | `security-architect` | Security | Security owner |
| Personal data processing purposes, retention | `privacy-specialist` | Security | Product owner + counsel |
| Release go/no-go, gate waivers, release freeze | `release-manager` | Release | Release owner |
| Merge to `main` | Author + reviewers | — | Human with merge rights |
| Production actions, incident mitigations | `incident-commander` (proposes) | — | On-call human |

## RACI for core processes

R — responsible, A — accountable, C — consulted, I — informed.

| Process | A | R | C | I |
| --- | --- | --- | --- | --- |
| Requirements | Product owner | `product-manager` | `qa-engineer`, `software-architect` | `delivery-manager` |
| Architecture | Architecture owner | `software-architect` | Architecture Council, `security-architect` | `product-manager` |
| Planning | Delivery owner | `delivery-manager` | `product-manager`, `software-architect` | Assignees |
| Development | Tech lead (human) | Engineering agents | `qa-engineer` | `delivery-manager` |
| Review | Tech lead (human) | `code-reviewer`, `security-reviewer` | Specialist reviewers | Author |
| Testing | Head of QA | `qa-engineer` | Engineers, `security-reviewer` | `delivery-manager` |
| Release | Release owner | `release-manager`, `devops-engineer` | Release Council | `product-manager` |
| Incidents | On-call human | `incident-commander` | `sre`, `security-architect` | Stakeholders |
| Knowledge | Head of engineering | `context-engineer` | All agents | All |

## Separation of duties

- The author of a change never approves it; the reviewer runs in a separate session.
- The proposer of a council decision is a member but not the facilitator.
- Whoever accepts a residual risk is not the one who introduced it.
