# Checklist: Release review

Owner: `release-validator` · Used in: pre-release gate, Release Council

## When to use

Every release candidate before go/no-go.

## Checklist

### Build

- [ ] One commit, artifacts with digests recorded in the release record.
- [ ] `npm run gates -- --stage pre-release` output attached; no required gate failing.

### Changes

- [ ] Version follows SemVer; breaking changes have migration notes.
- [ ] Migrations backward compatible with the previous version; order documented.
- [ ] Configuration and secret changes listed with rotation steps.

### Quality

- [ ] Acceptance evidence for every included story.
- [ ] Independent code and security reviews completed.
- [ ] Release testing report attached.

### Operations

- [ ] Error budget not exhausted (SLO status from `sre`).
- [ ] Rollback plan tested; what rollback does not undo is stated.
- [ ] Monitoring and alerts for new behaviour in place.

### Communication

- [ ] Release notes drafted; a human publishes them, or an agent on the release owner's explicit instruction ([release on instruction](../../policies/autonomy-levels.md#release-on-instruction)).
- [ ] Release Council record linked; human decision recorded.

## Evidence

Completed checklist in the release record (`vectora-kit/templates/release-record.md`).
