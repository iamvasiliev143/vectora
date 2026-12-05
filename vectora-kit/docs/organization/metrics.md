# Metrics dictionary

The single definition of every metric used as an agent KPI, in workflows and in reports. Agents reference metrics by id in their `## KPIs` section; `npm run agents:check` fails if an id is not defined here.

**Targets are not invented.** The "Target" column is set by the human owner of the metric; until then it reads "not set" and reports say "target not approved". A KPI is used to learn and improve the organization, never to rank individual humans.

How to measure: most metrics come from the tracker (GitHub Issues/Projects or Notion), git history, CI results, eval runs (`npm run evals`) and incident records in Project Brain. The "Source" column names it. Agent-level KPIs are computed per agent from handoff reports and review outcomes.

## Quality

| Metric | Definition | Formula | Source | Better | Target |
| --- | --- | --- | --- | --- | --- |
| `first-pass-acceptance` | Share of outputs accepted by the next owner or reviewer without rework | accepted without `CHANGES_REQUESTED` / all handed off | tracker states, review reports | higher | not set |
| `rework-rate` | Share of tasks returned at least once | returned tasks / completed tasks | tracker states | lower | not set |
| `defect-escape-rate` | Defects found after merge (or release) per merged change | escaped defects / merged changes | bug reports linked to PRs | lower | not set |
| `blocking-findings-per-change` | Blocking review findings per PR | blocker findings / reviewed PRs | review reports | lower | not set |
| `spec-clarity` | Clarifying questions raised after a task reached `READY` | questions after READY / ready tasks | task comments | lower | not set |

## Latency

| Metric | Definition | Formula | Source | Better | Target |
| --- | --- | --- | --- | --- | --- |
| `cycle-time` | Time from `READY` to `DONE` | median per period | tracker | lower | not set |
| `lead-time-for-changes` | Time from first commit to running in production (DORA) | median per period | git, deploy records | lower | not set |
| `review-turnaround` | Time from review request to verdict | median per period | PR events | lower | not set |
| `time-to-decision` | Time from decision request to recorded recommendation or ADR | median per period | RFC/ADR/council records | lower | not set |
| `time-to-mitigate` | Time from incident declaration to impact stopped | per incident | incident records | lower | not set |
| `mttd` | Mean time to detect: incident start to detection | mean per period | incident records | lower | not set |
| `mttr` | Mean time to restore service (DORA) | mean per period | incident records | lower | not set |

## Accuracy

| Metric | Definition | Formula | Source | Better | Target |
| --- | --- | --- | --- | --- | --- |
| `finding-precision` | Share of reported findings, claims or causes later confirmed valid | confirmed / reported | review follow-ups, evals | higher | not set |
| `finding-recall` | Share of seeded or known defects found | found / seeded | eval runs | higher | not set |
| `estimate-accuracy` | Effort estimate error | abs(actual − estimate) / actual | tracker | lower | not set |
| `forecast-accuracy` | Date or value forecast error at the forecast point | abs(actual − forecast) / forecast window | status reports | lower | not set |
| `decision-durability` | Share of decisions still in force after 6 months | not superseded or reverted / decided | ADR index, council records | higher | not set |

## Cost

| Metric | Definition | Formula | Source | Better | Target |
| --- | --- | --- | --- | --- | --- |
| `cost-per-task` | Model and tool cost per completed task, by agent and task type | spend / completed tasks | run tool reports | lower | not set |
| `cloud-cost-variance` | Actual cloud cost versus budget or model | (actual − budget) / budget | billing exports | closer to 0 | not set |
| `realized-savings` | Savings confirmed on bills after optimization | confirmed savings per period | billing exports | higher | not set |

## Risk

| Metric | Definition | Formula | Source | Better | Target |
| --- | --- | --- | --- | --- | --- |
| `open-risk-exposure` | Sum of open risks weighted by likelihood × impact | Σ score of open RAID risks | RAID logs | lower | not set |
| `change-failure-rate` | Share of changes or deployments causing an incident or rollback (DORA) | failed changes / changes | deploy and incident records | lower | not set |
| `escalation-timeliness` | Share of blockers or risks escalated within the agreed window | timely / all escalations | tracker, status reports | higher | not set |

## Coverage

| Metric | Definition | Formula | Source | Better | Target |
| --- | --- | --- | --- | --- | --- |
| `criteria-coverage` | Acceptance criteria covered by a test or described check | covered / all criteria | test plans, handoff reports | higher | not set |
| `test-coverage-delta` | Change in line/branch coverage of touched code | coverage after − before | CI coverage | ≥ 0 | not set |
| `doc-coverage` | Features, directories and endpoints with current documentation | documented / all | docs check, catalog | higher | not set |
| `threat-coverage` | Features crossing trust boundaries with a current threat model | modelled / all such features | threat models | higher | not set |
| `eval-coverage` | Active agents, skills and AI features with eval cases | with evals / all | `npm run evals` | higher | not set |
| `runbook-coverage` | Alerts with a verified runbook | with runbook / alerts | alert rules, runbooks | higher | not set |
| `alert-actionability` | Alerts that led to an action (not noise) | actioned / fired | alert history | higher | not set |
| `accessibility-conformance` | Screens passing automated and manual WCAG checks | passing / audited | a11y reports | higher | not set |
| `platform-coverage` | Supported platform matrix cells tested per release | tested / supported | compatibility reports | higher | not set |

## Maintainability

| Metric | Definition | Formula | Source | Better | Target |
| --- | --- | --- | --- | --- | --- |
| `complexity-trend` | Cyclomatic/cognitive complexity of hotspots over time | per period | static analysis | lower | not set |
| `tech-debt-ratio` | Share of the codebase or systems carrying registered debt or off-standard tech without ADR | debt items weighted / modules | debt register, audits | lower | not set |
| `dependency-freshness` | Dependencies within one major version of latest and without known vulnerabilities | fresh / all | dependency reports | higher | not set |
| `doc-freshness` | Documents, skills and brain entries reviewed within their review period | fresh / all | `npm run brain -- check`, git history | higher | not set |
| `knowledge-reuse` | Project Brain entries and skills cited in handoffs and decisions | cited items / items | handoff reports | higher | not set |
| `flaky-test-rate` | Test runs failing then passing without change | flaky runs / runs | CI history | lower | not set |

## Security

| Metric | Definition | Formula | Source | Better | Target |
| --- | --- | --- | --- | --- | --- |
| `vuln-remediation-time` | Time from vulnerability report to fix, by severity | median per severity | vulnerability register | lower | not set |
| `critical-vulns-open` | Open critical vulnerabilities and misconfigurations | count | scanners, register | lower | not set |
| `secret-exposures` | Secrets or personal data found in code, logs, artifacts or telemetry | count per period | secret scans | 0 | not set |
| `security-gate-pass-rate` | Security reviews and gates passing on first run | passed first time / runs | security reports, CI | higher | not set |
| `compliance-control-coverage` | Applicable controls with current evidence | evidenced / applicable | control matrix | higher | not set |

## Reliability

| Metric | Definition | Formula | Source | Better | Target |
| --- | --- | --- | --- | --- | --- |
| `slo-attainment` | Services meeting their SLO over the window | meeting / services with SLOs | SLO reports | higher | not set |
| `deployment-success-rate` | Deployments completed without rollback | successful / deployments | deploy records | higher | not set |
| `rollback-rate` | Deployments rolled back | rollbacks / deployments | deploy records | lower | not set |
| `incident-recurrence` | Incidents sharing a root cause with an earlier one | recurring / incidents | postmortems | lower | not set |

## Business impact

| Metric | Definition | Formula | Source | Better | Target |
| --- | --- | --- | --- | --- | --- |
| `predictability` | Planned work delivered in the period (sprint, milestone, release) | delivered planned / planned | tracker | higher | not set |
| `roadmap-delivery-rate` | Committed roadmap items delivered | delivered / committed | roadmap | higher | not set |
| `value-delivered` | Delivered items tied to an approved outcome metric that moved | items with outcome evidence / delivered | product analytics | higher | not set |
| `adoption` | Usage of a delivered capability (API, SDK, platform, feature) by its intended users | active users / target users | analytics | higher | not set |
| `developer-satisfaction` | Survey score of human developers about tooling, process and agents | survey mean | periodic survey | higher | not set |

## Organization scorecard

A periodic report (owner: `delivery-manager`) shows, per department: quality (`first-pass-acceptance`), latency (`cycle-time`), accuracy (`finding-precision`), cost (`cost-per-task`), risk (`change-failure-rate`), coverage (`eval-coverage`), maintainability (`tech-debt-ratio`), security (`critical-vulns-open`), reliability (`slo-attainment`) and business impact (`value-delivered`). Trends matter more than single values.
