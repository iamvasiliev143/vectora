# Engineering standards

Normative rules for code, documents and operations. Standards are short; methods live in skills, decisions in ADRs. A standard changes through the Engineering Council and a human approval; projects adapt a standard by an ADR that refines it.

| Standard | Covers | Enforced by |
| --- | --- | --- |
| [Naming](naming.md) | Files, code identifiers, agents, skills, branches | review, `agents:check` |
| [Folder structure](folder-structure.md) | Repository and module layout | `check:framework`, review |
| [Commits](commits.md) | Conventional Commits | review, semantic release |
| [Pull requests](pull-requests.md) | PR size, description, handoff report | `code-reviewer` |
| [Code review](code-review.md) | Review process and severity | `code-reviewer` |
| [Architecture](architecture.md) | Principles, dependency direction, decisions | `code-reviewer` |
| [Testing](testing.md) | Test levels, determinism, data | gates, `qa-engineer` |
| [Documentation](documentation.md) | Single source, structure, links | `check:docs` |
| [Logging](logging.md) | Structured logs, levels, PII | review |
| [Monitoring](monitoring.md) | Metrics, SLOs, alerts | `sre` |
| [Tracing](tracing.md) | Distributed tracing | `observability-engineer` |
| [Observability](observability.md) | Signals as a whole, correlation | production readiness |
| [Security](security.md) | Secure development baseline | security review |
| [Performance](performance.md) | Budgets and measurement | performance review |
| [Accessibility](accessibility.md) | WCAG 2.2 AA | `qa-engineer` |
| [API design](api-design.md) | REST/GraphQL/gRPC conventions | `api-engineer` |
| [Versioning](versioning.md) | SemVer, API versions, deprecation | release review |
| [Semantic release](semantic-release.md) | Automated versions and changelogs | release workflow |
