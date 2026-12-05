# Quality gates

Every change passes the same gates locally and in CI. The single source is [quality-gates.json](quality-gates.json); `npm run gates -- --stage <stage>` runs it ([script](../vectora-kit/scripts/gates.mjs)) and `npm run check` is the `pre-merge` stage. Command gates run through the project's package manager (npm, pnpm, Yarn or Bun).

## Stages

| Stage | When | Who runs |
| --- | --- | --- |
| `pre-merge` | Before handing off any change; on every PR in CI | Author agent, CI |
| `pre-release` | Before go/no-go | `release-manager`, CI |

## Gates

| Gate | Category | Stage | Kind | How |
| --- | --- | --- | --- | --- |
| Documentation links and anchors | documentation | pre-merge | command | `check:links` |
| Agents and skills schema | architecture | pre-merge | command | `agents:check` |
| Catalog up to date | documentation | pre-merge | command | `catalog:check` |
| Framework structure | architecture | pre-merge | command | `check:framework` |
| Project Brain entries | documentation | pre-merge | command | `brain -- check` |
| Eval cases valid | quality | pre-merge | command | `evals` |
| Script tests | tests | pre-merge | command | `test` |
| Project lint | lint | pre-merge | command | not configured — the project adds its linter |
| Formatting | formatting | pre-merge | command | not configured — the project adds its formatter |
| Type check | lint | pre-merge | command | not configured |
| Project tests | tests | pre-merge | command | not configured |
| Screenshot tests | tests | pre-merge | command | not configured, optional — a project with screenshot tests adds their command; see `visual-regression-testing` |
| Architecture rules (dependency direction) | architecture | pre-merge | command | not configured — see `clean-architecture` |
| Secret scanning | security | pre-merge | command | not configured — see `secrets-management` |
| Dependency audit | security | pre-merge | command | not configured |
| Independent code review | review | pre-merge | manual | `code-reviewer` report, verdict "Ready to merge" |
| Independent security review | security | pre-merge | manual | `security-reviewer` PASS when access, secrets, trust boundaries or invariants change |
| Performance validation | performance | pre-release | manual | `performance-report` within approved budgets for hot-path changes |
| Observability validation | observability | pre-release | manual | New behaviour has logs, metrics, traces and alerts per standards |
| Production readiness | readiness | pre-release | manual | `vectora-kit/checklists/production-readiness.md` for new services |
| Release review | release | pre-release | manual | `vectora-kit/checklists/release-review.md` by `release-validator` |

## Rules

- A **required** gate that fails blocks the stage. A gate marked "not configured" is reported, not silently passed; the project configures it during setup ([installation](../vectora-kit/docs/installation.md)).
- **Manual gates** are evidence gates: the runner lists them with the expected evidence; the handoff report or release record carries it.
- Gates are never disabled or weakened to make a change pass. A waiver is a Release Council decision approved by a human and recorded.
- Adding or changing a gate: Engineering Council, then update `quality-gates.json`, this page and CI.
