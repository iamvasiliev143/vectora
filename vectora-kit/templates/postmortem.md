# Postmortem

Blameless postmortem written after recovery (`root-cause-analysis` skill), stored in `project-brain/incidents/`; the live record during the incident is [incident-report.md](incident-report.md). The review is blameless: the goal is actions that prevent a repeat. Facts come from logs, metrics, action and restore protocols, not from memory. Personal data only masked; no secrets or tokens in the review.

| Section | Content |
| --- | --- |
| Summary | What happened and when; affected services, features and scopes |
| Impact | How many users and operations were affected, duration, lost or corrupted data, breached SLOs |
| Timeline | Start, detection, escalation, actions, recovery, resumption — with the source of every entry |
| Recovery | Restore point, data reconciliation results, what had to be fixed by hand |
| Root cause | The technical cause and why tests, review and monitoring did not catch it |
| What worked | Signals, runbooks and actions that helped |
| What did not work | Missed signals, inaccurate runbooks, escalation delays |
| Actions | Action, owner, task or ADR, deadline per the owner's decision |
| Open questions | What could not be established and who is finding out |
