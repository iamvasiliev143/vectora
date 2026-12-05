# Standard: Performance

## Scope

Performance budgets and measurement.

## Rules

1. Budgets (p95/p99 latency, error rate, bundle size, Web Vitals) come from approved documents; without one, reports say "threshold not approved".
2. Performance claims require before/after measurements on the same profile and environment, with repetitions.
3. Report tails, not means; count errors and timeouts separately.
4. Budgets are enforced in CI where measurable (bundle size, Lighthouse, benchmark thresholds).
5. No load tests against production or third parties without a human decision.

## Checks

- [ ] Performance report attached for hot-path changes.
