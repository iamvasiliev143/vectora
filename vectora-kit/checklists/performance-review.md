# Checklist: Performance review

Owner: `performance-reviewer` · Used in: hot-path changes, performance optimization workflow

## When to use

Changes to hot paths, queries, caching, client bundles or anything with an approved budget.

## Checklist

### Code

- [ ] No N+1 queries; batching used.
- [ ] No unbounded work (lists, loops, payloads); pagination present.
- [ ] No blocking calls on the event loop or request threads.

### Data

- [ ] Queries have plans checked; needed indexes exist; write cost of indexes considered.
- [ ] Caches have keys with tenancy, TTL and invalidation.

### Client

- [ ] Bundle within budget; code split by route.
- [ ] Large lists virtualized or paginated.

### Evidence

- [ ] Before/after measurements on the same profile for any speed claim.
- [ ] Tails (p95/p99) reported; threshold from an approved document or "not approved".

## Evidence

Performance review notes in the PR; performance report (`vectora-kit/templates/performance-report.md`) when measurement is required.
