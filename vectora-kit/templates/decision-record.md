# Decision record

Output of the [`decision-analysis`](../../.agents/skills/decision-analysis/SKILL.md) skill and every decision agent. Neutral, evidence-based; the human (or council) decides.

```markdown
# Decision: <question>

Requested by: <role> · Prepared by: <agent> · Date: YYYY-MM-DD · Deadline: <date>

## Drivers and constraints
| Criterion | Weight | Must-have? | Source |
| --- | ---: | --- | --- |

## Options
| Axis | Option A | Option B | Option C | Keep current |
| --- | --- | --- | --- | --- |
| Advantages | | | | |
| Disadvantages | | | | |
| Risk (likelihood × impact) | | | | |
| Cost (build + 3-year run) | | | | |
| Complexity | | | | |
| Migration difficulty (low/med/high + why) | | | | |
| Weighted score | | | | |

Facts cite sources; assumptions are marked "(assumption)".

## Sensitivity
Does the winner change if the top weight moves ±20%?

## Recommendation
Option: <id>. Confidence: <0–1> (rubric in decision-analysis). Revisit if: <conditions>. Evidence that would raise confidence: <spike, benchmark>.

## Open questions
```
