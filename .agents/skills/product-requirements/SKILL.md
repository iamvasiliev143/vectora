---
name: product-requirements
description: Product requirements — feature brief, requirements specification (PRD), "Done when" acceptance criteria, release scope, prioritization and roadmap, metrics, open questions for the owner. Use it when a feature idea needs to become a verifiable specification before design and planning (product brief, PRD, requirements, acceptance criteria, user stories, roadmap, prioritization).
metadata:
  category: product
---

# Product requirements

## Purpose

This skill turns a feature idea into a verifiable specification: brief, requirements, acceptance criteria and its place in a release. The product decision is made by the product owner. The skill gathers facts from documents, shows options and records open questions — it does not invent business rules, external agreements or deadlines.

## Inputs

- Idea or request, product vision, stakeholders.
- Constraints: invariants, ADRs, business context.

## Outputs

- Brief and PRD with acceptance criteria (`vectora-kit/templates/prd.md`).
- Open questions with addressees.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "requirements acceptance criteria"` for prior decisions, patterns and lessons.
- [AGENTS.md](../../../AGENTS.md) — the project's [invariants](../../../AGENTS.md#invariants) and the agents' working rules.
- [Documentation table of contents](../../../docs/README.md) and the [glossary](../../../docs/glossary.md).
- [Agents and workflow](../../../vectora-kit/docs/agents.md#workflow) — who takes the work after the requirements.
- [ADR index](../../../docs/adr/README.md) — decisions that constrain the feature.
- Scope and plan documents, if the project has them: product boundaries, release scope, implementation plan, acceptance matrix (for example `docs/product-scope.md`, `docs/release-scope.md`, `docs/acceptance-matrix.md`).
- Brief and specification templates — [../../../vectora-kit/templates/prd.md](../../../vectora-kit/templates/prd.md).

## Steps

1. **Brief.** The problem and the value for each type of user, the scope (next release or later), constraints and product boundaries.
   **Rule:** what the product deliberately does not do goes into "Out of scope" rather than being re-discussed in every task.
   Done when every field of the brief template is filled in, the owner is named and the scope is given with a link to the scope document (or the note "no scope document — owner's decision").
2. **Canon.** Find the documents, ADRs and specifications the feature relates to. A requirement that contradicts the canon is a question for the owner, not a new version of the rule.
   Done when every fact in the brief is a link and every assumption is a separate item with an owner who verifies it.
3. **Requirements specification.** Scenarios of users and external systems; rules; permissions and roles; audit of sensitive actions; data and retention; non-functional requirements; what is out of scope. Data schemas, statuses and API contracts live in their canonical documents — the feature specification links to them.
   Done when every scenario has a participant, an input, an expected result and a link to the canon.
4. **Invariants and risks.** Check the feature against the project's [invariants](../../../AGENTS.md#invariants). Mark whether it touches personal data (→ `privacy`), access and secrets (→ `threat-modeling`), performance (→ `performance`). A rule that needs external confirmation (legal, contractual) is marked "requires confirmation" with an addressee.
   Done when the specification has an "Invariants and risks" section with a conclusion or a question for every item.
5. **Acceptance criteria.** For every requirement — "Done when": an observable result, the environment (local, test, production), the evidence. If the project has an acceptance matrix — the row the criterion closes.
   **Rule:** a criterion states the result, not the implementation; "convenient", "fast", "reliable" without a number are not accepted.
   Done when every criterion is verifiable and has an environment and evidence.
6. **External decisions.** Separate what external parties decide (customer, partners, lawyers) from the team's decisions. Questions go to the project's decision list or tracker instead of staying in the task text.
   Done when every external decision has a question, an addressee and the work that waits for the answer.
7. **Prioritization and roadmap.** Blockers of the next release come before improvements; later releases are approved separately with their own acceptance. Take dependencies and the risk of violating invariants into account. The priority scale is the one the project accepted (if there is none, propose one and record the owner's decision). The priority is approved by the owner; the skill proposes it with reasoning.
   Done when the feature has a proposed priority, release, reasoning and the owner of the decision.
8. **Metrics.** A product and an operational metric with a data source and a threshold.
   Done when every metric has a source and a threshold or the note "not applicable" with a reason.
9. **Handover** per the [workflow](../../../vectora-kit/docs/agents.md#workflow): technical design and ADR — `software-architect` (`architecture-decisions`), access requirements — `security-architect` (`threat-modeling`), personal data — `privacy-specialist`, plan — `delivery-manager` (`delivery-planning`), test plan — `qa-engineer` (`test-strategy`).
   Done when open questions are listed with addressees and the next owner is named.

Tasks and questions can be tracked in GitHub Issues/Projects or in Notion — the project decides where. The specification stays in the repository; the tracker links to it.

## Best practices

- Criteria describe observable results with evidence.
- Negative scenarios are criteria too.
- Non-goals prevent scope creep.

## Common mistakes

- Inventing business rules.
- Criteria like "fast" or "reliable".
- Mixing solution design into requirements.

## Example

Team invitations brief → PRD with 6 scenarios and criteria like "an expired link returns 410 and creates no membership — integration test".

## Reusable prompt

```text
Apply the product-requirements skill (.agents/skills/product-requirements/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Turn the idea into a brief and PRD with scope, non-goals, scenarios and observable acceptance criteria; list open questions.
Cite evidence for every claim; list open questions separately.
```

## Checks

- [ ] The scope (next release or later) is given with a link or the owner's decision.
- [ ] Schemas, statuses and APIs are not duplicated — links to canonical documents.
- [ ] Every acceptance criterion is verifiable and has an environment and evidence.
- [ ] The "Invariants and risks" and "Out of scope" sections are filled in.
- [ ] External decisions are moved to the decision list or tracker with addressees.
- [ ] Terms follow the [glossary](../../../docs/glossary.md); new terms are added there.

## Out of scope

- Technical design and ADRs — `architecture-decisions`; work plan — `delivery-planning`.
- Threat model — `threat-modeling`; personal data — `privacy`.
- Document formatting and the table of contents — `documentation`.
