# Runbook template

One runbook — one signal or one procedure. Actions — only those documented in the project. The runbook is executed by the on-call engineer step by step without the change's author; agents do not execute runbooks in production.

| Section | Content |
| --- | --- |
| Signal | Metric or query, threshold, source of the threshold (a document or "question for the owner") |
| Executor | On-call role; who may perform actions with side effects |
| Symptoms | What the on-call engineer sees: alert, dashboards, logs |
| Check | Steps that distinguish a failure from normal operation; what to keep as evidence (request and operation IDs, time, version, scope) |
| Actions | Numbered steps with a link to the document where the action is defined: version rollback, disabling with a flag, load shedding, failover to a standby |
| What keeps working | What remains available and to what extent |
| Resumption | The condition for returning to normal operation, required reconciliations, who decides |
| Escalation | When and to whom it is handed over; what data to pass on |
| Protocol | What is recorded: time, scope, initiator, version, reason, decisions, reconciliation results |
| Status | draft / verified by a drill <date> |
