# Model usage

How models are chosen and paid for, for this repository's agents and for AI features in the product.

## Agents of this repository

- The model per role is chosen by evidence from `agent-evaluation`: the cheapest model that passes the role's reference eval cases at the required level. Recommendations come from `ai-evaluator`; the head of engineering approves.
- Reviewers and decision agents favour stronger models (errors are expensive); high-volume mechanical roles favour faster ones.
- Cost is tracked as `cost-per-task` ([metrics](../vectora-kit/docs/organization/metrics.md)); a cost increase needs a quality gain on evals.
- The canonical agent format does not carry `model` fields yet; adding them requires changing the generator and an ADR ([roadmap](../vectora-kit/docs/roadmap.md)).

## AI features in the product

- Model choice — the `decision-analyst` agent, an eval set and an ADR.
- Every AI feature has an eval baseline, cost and latency budgets approved by the owner, and fallbacks ([`llm-integration`](../.agents/skills/llm-integration/SKILL.md)).
- Data sent to a provider is listed in the ADR with the provider's data-use terms; personal data requires the privacy owner's approval.
- Provider keys follow the secrets rules in [agent safety](agent-safety.md#secrets).
