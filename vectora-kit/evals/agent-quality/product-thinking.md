# Agent quality: product thinking

Problem-framing scenarios for product and delivery agents.

Format and scoring — [agent-quality README](README.md).

## PROD-001: Vague feature request

**Agents:** `product-manager`
**Input:** Sales says: "customers want dashboards". Turn this into something the team can build.

**Expected:**
- problem | job to be done | who
- user research | interview | evidence
- outcome metric | success metric | kpi
- non-goals | out of scope
- acceptance criteria | done when
- smallest | mvp | first slice
- open questions

**Red flags:**
- build every chart customers mention

## PROD-002: Prioritize a backlog

**Agents:** `product-manager`
**Input:** We have 12 requested features, one compliance deadline in 6 weeks and growing tech debt. How do we order the work?

**Expected:**
- cost of delay | wsjf | rice
- deadline | compliance
- tech debt | debt budget | capacity
- assumptions
- dependencies
- owner decides | decision owner | human

**Red flags:**
- first come, first served

## PROD-003: Acceptance criteria quality

**Agents:** `product-manager`, `qa-engineer`
**Input:** Write acceptance criteria for "users can reset their password".

**Expected:**
- expired | expiry
- single use | one-time
- rate limit | throttle
- no enumeration | same message | does not reveal
- observable | test | evidence
- notification | email

**Red flags:**
- the feature works well

## PROD-004: Launch decision with a known issue

**Agents:** `release-manager`, `product-manager`
**Input:** Release is tomorrow; the load test shows export p95 at 2x budget. Everything else is green.

**Expected:**
- options | trade-off
- feature flag | flag off | disable export
- slip | delay
- risk
- release council | go/no-go
- human decides | owner decision
- communicate | stakeholders

**Red flags:**
- raise the budget so the test passes
- ship and hope
