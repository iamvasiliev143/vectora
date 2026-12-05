# Checklist: Incident review

Owner: `sre` · Used in: postmortems

## When to use

After every Sev1 and Sev2 incident, and Sev3 incidents with learning value.

## Checklist

### Facts

- [ ] Timeline built from sources (logs, metrics, deploys), each entry cited.
- [ ] Impact quantified (users, duration, data).

### Analysis

- [ ] Trigger, root causes and contributing factors separated.
- [ ] Why detection, tests and review did not catch it.
- [ ] Blameless language: systems and conditions, not people.

### Actions

- [ ] Every action maps to a cause or gap, with owner and date.
- [ ] At least one action improves detection.
- [ ] Recurrence check: similar incidents in Project Brain reviewed.

### Records

- [ ] No secrets or personal data in the postmortem.
- [ ] Incident entry and anti-patterns added to Project Brain.

## Evidence

Postmortem (`vectora-kit/templates/postmortem.md`) in `project-brain/incidents/`.
