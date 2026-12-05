# Security report

Output of `security-reviewer` or security assessments. Never include secret values; use fingerprints.

```markdown
# Security report: <PR / component>

Reviewer: <agent> · Date: YYYY-MM-DD · Scope: <diff or component> · Threat model: <link>

## Verdict
PASS | FAIL

## Findings
| # | Severity | Category (OWASP / STRIDE) | Location (file:line) | Scenario | Evidence | Fix / test |
| --- | --- | --- | --- | --- | --- | --- |

## Checks passed
| Item | Evidence | ADR / invariant |
| --- | --- | --- |

## Residual risks for human decision
## Handed over
```
