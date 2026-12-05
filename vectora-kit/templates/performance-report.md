# Performance measurement report

Template for step 7 of the `performance` skill. An empty field is not removed: write "not measured" with a reason. Metrics that do not apply to the project are removed with a note in the "Profile" explaining why.

## Server side and background processes

```markdown
# Measurement: <change or acceptance scenario>

- Question: regression / improvement / acceptance against a budget — what we confirm
- Threshold and source: link to a document or "threshold not approved" (question for the owner: …)
- Build before / after: commit or image digest

## Profile
- Operation mix and shares:
- Parallel users or requests per second; data distribution and "hot" keys:
- External dependencies: latency, failure rate, retries:
- Warm-up, duration, number of run repetitions:
- Environment: resources, storage version and parameters, pool sizes:
- Tool: name and version (before an ADR — "preliminary, requires an ADR")
- Raw results: path

| Metric | Before | After | Change |
| --- | ---: | ---: | ---: |
| p50 / p95 / p99 per operation, ms | | | |
| Error and timeout rate per operation, % | | | |
| CPU, peak, % | | | |
| Memory, peak, MB | | | |
| Event loop delay or thread utilization, p99 | | | |
| Query or transaction time p95, ms | | | |
| Lock wait p95, ms | | | |
| External dependency wait p95, ms | | | |
| Connection pool utilization, peak | | | |
| Queue length and age of the oldest job, s | | | |

## Cost location
Trace, query plan or CPU profile — what it shows; or "no bottleneck found" and a list of what was checked.

## Outcome
conforms to the threshold of document X / does not conform / threshold not approved

## Residual risks and open questions
```

## Client

```markdown
# Client measurement: <screen, change>

- Question:
- Threshold and source: build budget or document / "threshold not approved"
- Build before / after:

## Profile
- Browser, device, network:
- User role and scope:
- Data volume: items in the list, page size
- Scenario: opening the screen, navigation, filter, sort, export
- Number of run repetitions:
- Raw results: path

| Metric | Before | After | Change |
| --- | ---: | ---: | ---: |
| Initial bundle, KB (against the budget) | | | |
| Time to interactive, ms | | | |
| Response to a key action, ms | | | |
| Render duration, peak, ms | | | |
| Network requests per scenario | | | |

## Cost location
## Outcome
## Residual risks and open questions
```
