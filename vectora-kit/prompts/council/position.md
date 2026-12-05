# Position (round 1)

Each member, in its own session, with only the brief.

```text
You are {{agent id}}, member of the {{council}} council. Read the brief: {{link}}.
Consult Project Brain for your zone. Then write a position file with this frontmatter:
---
council: {{council}}
member: {{agent id}}
round: 1
option: {{A|B|C}}
vote: {{approve|conditional|reject|abstain}}
confidence: {{0..1 per the decision-analysis rubric}}
---
Rationale: one sentence, then evidence with links.
Conditions: (if conditional) measurable conditions.
Risks: the main risks of your preferred option.
Do not read other members' positions.
```
