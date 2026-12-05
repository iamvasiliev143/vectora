# Policies

Rules that govern what agents may do, who approves what, and what every change must pass. Policies are short and normative; the reasons live in ADRs. A policy change is an Engineering or Security Council decision approved by a human.

| Policy | Governs |
| --- | --- |
| [Autonomy levels](autonomy-levels.md) | What agents do on their own, with review, or only with a human |
| [Approval matrix](approval-matrix.md) | Who decides and approves each type of decision; RACI |
| [Quality gates](quality-gates.md) | The automated and manual gates every change passes; config in [quality-gates.json](quality-gates.json) |
| [Review routing](review-routing.json) | Which independent reviewers a change needs, by changed paths ([runtime](../vectora-kit/runtime/README.md)) |
| [Team routing](team-routing.json) | Which specialists join a request's team, by the zones (concerns) it touches; lexicon for requests in other languages ([runtime](../vectora-kit/runtime/README.md)) |
| [Councils](councils.json) | Machine-readable council charters ([explained](../vectora-kit/docs/organization/councils.md)) |
| [Agent safety](agent-safety.md) | External content, tools, MCP, prompt injection, secrets |
| [Data handling](data-handling.md) | Synthetic data, personal data, production data, retention of agent artefacts |
| [Model usage](model-usage.md) | Model choice per role, cost limits, provider data rules |

[AGENTS.md](../AGENTS.md) carries the short form of the invariants and restrictions; these documents are the full form.
