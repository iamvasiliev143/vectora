# Playbooks

Step-by-step responses to operational situations. **Humans execute production actions [H]; agents analyse and prepare [A]** ([autonomy levels](../../policies/autonomy-levels.md)). Each playbook has trigger, severity, roles, immediate actions, diagnosis, mitigation, recovery, verification, communication, follow-up and what not to do. Coordination — [production incident](../workflows/production-incident.md), [security incident](../workflows/security-incident.md) and [emergency response](../workflows/emergency-response.md) workflows; templates — [incident report](../templates/incident-report.md), [postmortem](../templates/postmortem.md), [runbook](../templates/runbook.md).

| Playbook | Situation |
| --- | --- |
| [Production outage](production-outage.md) | Service or core journey down |
| [Database outage](database-outage.md) | Database unavailable, read-only or saturated |
| [Region outage](region-outage.md) | Cloud region or zone impaired |
| [Security breach](security-breach.md) | Unauthorized access or exfiltration |
| [Leaked secrets](leaked-secrets.md) | Credentials exposed |
| [Rollback](rollback.md) | Return to the last good release |
| [Scaling under load](scaling.md) | Load exceeds capacity |
| [Disaster recovery](disaster-recovery.md) | Primary environment or data lost |
| [Cloud migration](cloud-migration.md) | Moving workloads between environments |
| [Framework migration](framework-migration.md) | Moving code to a new framework |
| [Release failure](release-failure.md) | Deployment or verification fails |
| [Performance degradation](performance-degradation.md) | Latency or throughput degrades |
| [Memory leak](memory-leak.md) | Unbounded memory growth |
| [High CPU](high-cpu.md) | CPU saturation |
| [High latency](high-latency.md) | Slow requests and timeouts |
| [Broken deployment](broken-deployment.md) | New instances fail to start |
