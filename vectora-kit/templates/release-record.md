# Release record

Filled in by `release-manager` and `devops-engineer` for every release; verified by `release-validator` with the [release review checklist](../checklists/release-review.md). A field without a value is "not applicable" with a reason. Adjust the artifact and environment rows to the project once and keep them in this template.

## Build

| Field | Value |
| --- | --- |
| Commit SHA | |
| Release version | |
| Artifact 1 (image, package, static files): version and digest or hash | |
| Artifact 2: version and digest or hash | |
| Output of `npm run check` | |
| Previous accepted release | |

## Migrations

| Migration | Role (application / privileged) | Compatible with the previous version | Test or approved plan |
| --- | --- | --- | --- |
| | | yes / no | |

## Configuration and contracts

| Field | Value |
| --- | --- |
| New and changed parameters in the configuration reference | |
| New secrets and their rotation procedure | |
| Contract description updated | yes / unchanged |
| Changelog entry | |
| New contract version for incompatible changes | yes / not required |

## Infrastructure

| Environment | Change plan attached | Replaced and deleted resources |
| --- | --- | --- |
| <environment> | yes / no | list or "none" |

## Release notes

- Changes:
- Migrations and compatibility:
- Configuration changes:
- Contract changes:
- Known limitations:
- Installation order:
- Post-installation checks:
- Version rollback: steps and the condition under which it is not allowed:
- What a rollback does not undo:
- Security updates and urgency:

## Open decisions

| Question | Status |
| --- | --- |
| Pinning of dependency and CI action versions | |
| SBOM and artifact signing | |
| Secret and vulnerability scanning in CI | |
| Required CI checks | |
