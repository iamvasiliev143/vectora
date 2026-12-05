# Standard: Pull requests

## Scope

Every change merged into `main`.

## Rules

1. A PR implements one task card and stays within its allowed files.
2. Size: aim for under ~400 changed lines of non-generated code; split larger work (contract, then implementation).
3. The description is the handoff report ([template](../templates/handoff-report.md), [.github template](../../.github/pull_request_template.md)) with gate evidence.
4. Changes to authorization, secrets, trust boundaries or invariants are marked "needs independent review".
5. The author never approves or merges their own PR; merging is a human decision.

## Checks

- [ ] `code-reviewer` triage: ready.
- [ ] Required reviews completed; gates green.
