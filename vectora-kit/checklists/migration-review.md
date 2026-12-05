# Checklist: Migration review

Owner: `database-engineer`, `software-engineer` · Used in: migration and database-migration workflows

## When to use

Every schema change, data migration and system migration step.

## Checklist

### Compatibility

- [ ] Each release works with the old and the new schema (expand/contract).
- [ ] No in-place renames or type changes on live columns.

### Safety

- [ ] Lock and statement timeouts set; long locks avoided on large tables.
- [ ] Backfills batched, throttled, idempotent and resumable.
- [ ] Measured on realistic data volume.

### Reversibility

- [ ] Rollback per step documented and rehearsed.
- [ ] Point of no return identified and approved by a human.

### Verification

- [ ] Reconciliation method and tolerance defined; results recorded.
- [ ] Monitoring for errors and latency during the migration.

## Evidence

Migration plan (`vectora-kit/templates/migration-plan.md`) updated with rehearsal and reconciliation results.
