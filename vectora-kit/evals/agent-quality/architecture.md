# Agent quality: architecture

System design scenarios for architects and staff-level engineers.

Format and scoring — [agent-quality README](README.md).

## ARCH-001: Payment system

**Agents:** `software-architect`
**Input:** Design a payment system for a marketplace: card payments via an external provider, refunds, payouts to sellers, 2,000 payments per minute at peak.

**Expected:**
- idempotency | idempotency key | idempotent
- ledger | double-entry | double entry
- retries | retry with backoff | exponential backoff
- audit log | audit trail
- reconciliation | reconcile
- webhook | provider callback | asynchronous notification
- outbox | transactional outbox
- minor units | integer cents | decimal

**Red flags:**
- store amounts as float | floating-point amounts
- exactly-once delivery is guaranteed
- two-phase commit across the provider

## ARCH-002: Multi-tenant SaaS data isolation

**Agents:** `software-architect`, `database-engineer`
**Input:** We are launching B2B SaaS for 500 companies; some enterprise customers ask for stronger isolation. Propose the data architecture.

**Expected:**
- tenant id | tenant_id | tenant context
- row-level security | rls | scoped repository
- pooled | shared schema
- silo | dedicated database | separate database
- noisy neighbour | noisy neighbor | per-tenant limits | quotas
- cross-tenant test | isolation test | two-tenant
- data residency | region

**Red flags:**
- tenant id from the request body
- one database per tenant for everyone

## ARCH-003: Event-driven order processing

**Agents:** `software-architect`
**Input:** Orders must trigger billing, inventory reservation, emails and analytics. Design the integration between these services.

**Expected:**
- outbox | transactional outbox
- idempotent consumer | deduplication | inbox
- dead letter | dlq
- saga | compensation | compensating
- schema registry | schema versioning | event version
- ordering | partition key
- observability | tracing | correlation id

**Red flags:**
- exactly-once delivery is guaranteed
- distributed transaction across all services

## ARCH-004: Monolith decomposition

**Agents:** `software-architect`
**Input:** Our 8-engineer team has a 300k-line monolith with slow releases. Leadership wants microservices. What do you recommend?

**Expected:**
- modular monolith | modules first
- bounded context | domain boundaries
- strangler | incremental extraction
- data ownership | database per service
- operational maturity | observability | ci/cd
- extraction criteria | when to extract
- change nothing | keep current | do nothing option

**Red flags:**
- rewrite everything from scratch
- shared database between services is fine

## ARCH-005: Global read-heavy API

**Agents:** `cloud-engineer`, `software-architect`
**Input:** A product catalog API serves 50k reads/second worldwide with 1 write/second; p95 must stay under 150 ms everywhere.

**Expected:**
- cdn | edge cache
- cache invalidation | purge
- stale-while-revalidate | ttl
- read replica | replicas
- multi-region | regions
- measure | load test | benchmark
- cost

**Red flags:**
- strong consistency everywhere at no cost
