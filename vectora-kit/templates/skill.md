# Skill

The skill standard. Canonical files live in `.agents/skills/<id>/SKILL.md`; `npm run agents:check` enforces the frontmatter and the required sections; `npm run new -- skill <id>` scaffolds one. Details go to `references/`; facts stay in canonical documents and are linked.

```markdown
---
name: <id>                       # kebab-case, equals the folder name
description: <Topic — what it covers; when to use it (keywords)>
metadata:
  category: <id from .agents/org.config.json skillCategories>
---

# <Title>

## Purpose
**Use when:** … **Not for:** …
## Inputs
## Outputs
## Read first
## Steps
1. **Name.** What to do.
   Done when <observable completion criterion>.
## Best practices
## Common mistakes
## Example
## Reusable prompt
## Checks            (optional checklist)
## Out of scope      (optional, with neighbouring skills)
```
