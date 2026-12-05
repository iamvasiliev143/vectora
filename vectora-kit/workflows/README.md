# Workflows

Multi-agent processes. Each workflow lists actors, inputs, a sequence diagram with parallel groups, checkpoints, quality gates, escalation and artifacts. Routing from request type to workflow — [organization structure](../docs/organization/structure.md#routing). Every step is an [agent task](../docs/agents.md#agent-task); agents inactive in the current profile are replaced by their fallback.

| Workflow | When |
| --- | --- |
| [New feature](new-feature.md) | A new capability from idea to release |
| [Bug fix](bug-fix.md) | A defect: reproduce, test-first fix, review |
| [Spike](spike.md) | Time-boxed experiment to reduce uncertainty |
| [Research](research.md) | Facts from primary sources |
| [Architecture change](architecture-change.md) | Significant structural or technology decision via council |
| [Migration](migration.md) | Systems, frameworks or clouds moving in reversible steps |
| [Database migration](database-migration.md) | Schema and data changes without downtime |
| [Hotfix](hotfix.md) | Urgent production fix with expedited review |
| [Production incident](production-incident.md) | Restore service, communicate, learn |
| [Security incident](security-incident.md) | Contain, eradicate, recover, preserve evidence |
| [Emergency response](emergency-response.md) | Multi-system crisis under one command |
| [Performance optimization](performance-optimization.md) | Measured speed or efficiency improvement |
| [Dependency upgrade](dependency-upgrade.md) | Keeping dependencies current and safe |
| [AI feature](ai-feature.md) | LLM/ML features with evals and guardrails |
| [RAG feature](rag-feature.md) | Grounded answers over permitted sources |
| [MCP integration](mcp-integration.md) | Building or connecting MCP servers |
| [Release](release.md) | Validated release with council and human go/no-go |
| [Rollback](rollback.md) | Back to the last good version |

Required sections are checked by `npm run check:framework`.
