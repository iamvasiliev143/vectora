# Playbook: Security breach

Evidence of unauthorized access, data exfiltration or compromise.

Legend: **[H]** — performed by a human with access; **[A]** — agent-assisted analysis or preparation. Agents never act on production ([autonomy levels](../../policies/autonomy-levels.md)). Coordinate with the [security incident workflow](../workflows/security-incident.md).

## Trigger and detection

- Security alerts, anomalous access, external reports, leaked data found.

## Severity

| Severity | Condition |
| --- | --- |
| Sev1 | Confirmed compromise or data exposure |
| Sev2 | Suspected compromise under investigation |

## Roles

- `incident-commander` — coordination, timeline, updates [A]
- `sre` — diagnosis and mitigation proposals [A]
- `security-architect` — security lead [A]
- `privacy-specialist` — personal data impact [A]
- `security-engineer` — evidence review [A]
- Human on call — executes every production action [H]

## Immediate actions

First 15 minutes.

1. [H] Notify the security owner; start the security incident workflow.
2. [H] Preserve evidence: snapshot logs and affected systems before changes.
3. [H] Contain: revoke sessions and credentials, isolate hosts, block indicators.

## Diagnosis

1. [A] Build the attack timeline from audit logs.
2. [A] Determine entry point, scope, data touched.
3. [A] Check persistence mechanisms and lateral movement.

## Mitigation

1. [H] Rotate all potentially exposed secrets ([leaked secrets](leaked-secrets.md)).
2. [H] Patch the entry point; deploy via hotfix workflow.
3. [H] Remove persistence; rebuild from trusted images.

## Recovery

1. [H] Restore services from clean state; monitor heightened.
2. [H] Counsel decides notifications; humans communicate.

## Verification

- No indicators of compromise over the monitoring window.
- All exposed credentials rotated and old ones invalid.

## Communication

- [H] Communication restricted to need-to-know until counsel advises.
- [A] Drafts for internal updates only, factual and without speculation.

## Follow-up

- Postmortem per `vectora-kit/templates/postmortem.md` within the agreed period; actions with owners; Project Brain entry by `context-engineer`.

## Do not

- Wipe systems before evidence is preserved.
- Discuss details in public channels.
- Have agents contact external parties.
