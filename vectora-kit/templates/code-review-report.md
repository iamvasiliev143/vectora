# Review report and severity scale

## Scale

| Level | When | What the author does |
| --- | --- | --- |
| Blocker | An invariant from `AGENTS.md` or an ADR is violated; data loss or corruption, access to someone else's data, a secret in code are possible; an acceptance criterion is not met; tests fail | Fixes it before merging |
| Major | A real failure scenario outside the invariants: an unhandled external system error, a race without data corruption, no test for new behaviour, a document contradicts the code | Fixes it or records the owner's decision |
| Suggestion | Readability, names, small simplifications; a finding without a failure scenario and without a violated rule | At the author's discretion |

Raising a level requires evidence; lowering it requires a link to a document that allows the behaviour.

## Template

```markdown
# Review: <task>

Base: <sha or "working tree"> · Head: <sha or snapshot time> · Reviewer: <agent or human> · Date: <date>

## Verdict
Ready to merge | Changes needed

## Specification
| Criterion | Status | Evidence |
| --- | --- | --- |
| <criterion> | met / not met / not verifiable | <test or file:line> |

## Findings
1. **<Blocker | Major | Suggestion>** `<file>:<line>` — <what is wrong>.
   Scenario: <input> → <wrong result> | Violated rule: <document:line>.
   Document: <link to an ADR, AGENTS.md or a skill>.

## Checks
<commands and outcome: npm run check, npm run check:docs, npm run agents:check>

## Handed over
- security-reviewer: <what> | not needed: <why>
- privacy-specialist: <what> | not needed: <why>

## Open questions for the owner
- <question with links to document lines>
```

## Common blockers

Blockers are violations of the [invariants](../../AGENTS.md#invariants) and of the "Checks" lists of the relevant skills. No separate list is kept here, so as not to diverge from them.
