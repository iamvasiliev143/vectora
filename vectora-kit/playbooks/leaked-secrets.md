# Playbook: Leaked secrets

A credential, key or token was exposed in code, logs, artifacts, chat or a public place.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [security incident workflow](../workflows/security-incident.md).

## Trigger and detection

- Secret scanner finding, provider alert, manual discovery.

## Severity

| Severity | Condition |
| --- | --- |
| Sev1 | Production secret exposed publicly |
| Sev2 | Secret exposed internally or non-production secret public |
| Sev3 | Test or revoked secret exposed |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `security-reviewer` — exposure scope, redacted [A]
- `security-architect` — rotation plan [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [H] Revoke or rotate the secret immediately — rotation beats history cleanup.
2. [A] Identify secret type, owner and scope by fingerprint (never print the value).
3. [A] Find every location: branches, forks, CI logs, artifacts, images.

## Diagnosis

1. [A] Check access logs for use of the secret since exposure.
2. [A] Determine how it leaked (commit, log line, debug output).

## Mitigation

1. [H] Rotate dependent credentials; update secret store; redeploy consumers.
2. [H] Remove from artifacts and logs; rewrite history only if required and decided.

## Recovery

1. [H] Confirm services use the new secret; old one rejected.

## Verification

- Old secret invalid; no unauthorized use found or incident escalated.

## Communication

- [A] `incident-commander` drafts updates: impact, what we are doing, next update time; a human sends them.
- Internal updates every 30 minutes for Sev1, every 60 minutes for Sev2, until resolved.

## Follow-up

- Add a prevention: pre-commit scan, log filter, CI masking.
- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Paste the secret into tickets, chats or reports.
- Assume a deleted commit removes exposure.
