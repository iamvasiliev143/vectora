# Standard: Code review

## Scope

Independent review of every PR.

## Rules

1. Reviews run in a fresh session with the task card, criteria, diff and linked ADRs only.
2. Severity scale and report format: [code review report](../templates/code-review-report.md) — Blocker, Major, Suggestion.
3. Every finding has location, failure scenario or violated rule, and evidence; style preferences without a rule are suggestions.
4. Each acceptance criterion is marked met / not met / not verifiable.
5. Specialist reviews are added by path and risk: security, performance, architecture, dependency.

## Checks

- [ ] Verdict recorded.
- [ ] Specialists called where required.
