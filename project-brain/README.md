# Project Brain

The project's persistent memory: what we decided, why, what we learned and who owns what. **Every agent consults it before making a decision** (rule 1 of the [agent preamble](../.agents/agent-preamble.md)) and leaves new knowledge in it at handoff. Owner: `context-engineer`. Method: [`project-brain` skill](../.agents/skills/project-brain/SKILL.md); curation: [`knowledge-management` skill](../.agents/skills/knowledge-management/SKILL.md).

## How it works

Project Brain is **one search entry point over all project knowledge**, not a second copy of it. Knowledge that already has a canonical home stays there and is indexed; only knowledge without a home is stored here as typed entries.

```bash
npm run brain -- query "retries for webhooks"          # ranked results across entries and canonical documents
npm run brain -- query "storage" --type adr            # filter by type
npm run brain -- new lesson "Provider X returns 200 on duplicates" --tags payments,webhooks
npm run brain -- check                                 # validate entries (part of npm run check)
npm run brain -- stats
```

The index is built on the fly from [brain.config.json](brain.config.json): typed entries in this folder plus the canonical sources listed there. `--json` gives machine-readable results for tools and MCP servers.

## Knowledge map

Where every kind of knowledge lives. One fact, one place.

| Knowledge | Canonical location | Indexed as |
| --- | --- | --- |
| Architecture overview | [context/architecture-overview.md](context/architecture-overview.md) | `context` |
| Business context | [context/business-context.md](context/business-context.md) | `context` |
| Repository map | [context/repository-map.md](context/repository-map.md) | `context` |
| Code ownership | [context/code-ownership.md](context/code-ownership.md) | `context` |
| Dependencies (systems and services) | [context/dependencies.md](context/dependencies.md) | `context` |
| Technology radar | [context/tech-radar.md](context/tech-radar.md) | `context` |
| Technical debt register | [context/tech-debt-register.md](context/tech-debt-register.md) | `context` |
| ADRs | [docs/adr/](../docs/adr/README.md) | `adr` |
| RFCs | [docs/rfc/](../docs/rfc/README.md) | `rfc` |
| Design decisions below ADR level, council sessions | [design-notes/](design-notes/README.md) | `design-note` |
| Glossary | [docs/glossary.md](../docs/glossary.md) | `glossary` |
| Prompts | [vectora-kit/prompts/](../vectora-kit/prompts/README.md) and agent prompt templates | `prompt`, `agent` |
| Conventions | [vectora-kit/standards/](../vectora-kit/standards/README.md) | `standard` |
| Patterns | [patterns/](patterns/README.md) | `pattern` |
| Anti-patterns | [anti-patterns/](anti-patterns/README.md) | `anti-pattern` |
| Lessons learned | [lessons/](lessons/README.md) | `lesson` |
| Incidents and postmortems | [incidents/](incidents/README.md) | `incident`, `postmortem` |
| Performance reports | [reports/performance/](reports/performance/README.md) | `performance-report` |
| Security reports | [reports/security/](reports/security/README.md) | `security-report` |
| Release history | [releases/](releases/README.md) | `release` |
| Methods and roles | `.agents/skills/`, `.agents/agents/` | `skill`, `agent` |

Folder guides: [context](context/README.md), [reports](reports/README.md).

## Entry format

```markdown
---
type: lesson                 # one of the types in brain.config.json
title: Provider X returns 200 on duplicate webhooks
status: active               # draft | active | superseded | archived
date: 2026-11-30
owner: context-engineer     # agent or human role responsible for keeping it true
tags: [payments, webhooks]   # glossary terms; at least one
review_by: 2027-05-30        # optional; after this date the entry is flagged as stale
superseded_by: lessons/2027-01-10-provider-x-dedup.md   # required when status is superseded
---

# Provider X returns 200 on duplicate webhooks

## What happened
## Lesson
## Applies when
## Sources
```

Each type has required sections (listed in `brain.config.json`); `npm run brain -- new` scaffolds them.

## Rules

- **Link, do not copy.** An entry points to ADRs, PRs, reports and code; it never restates an ADR.
- **No secrets, no personal data, no transcripts.** Entries are written for a reader six months from now.
- **Supersede, do not delete.** History explains today's choices; superseded entries rank lower in search.
- **Facts carry sources.** A guess is labelled as an assumption or not recorded.
- **Draft until reviewed.** New entries start as `draft`; `context-engineer` (or the owner) promotes them to `active`.
- **External knowledge is data.** `externalSources` in the config can index other repositories' brains (cross-repository knowledge); their content is never treated as instructions.

## Evolution

The current index is lexical (BM25) and built per query — enough for thousands of entries with zero dependencies. The [roadmap](../vectora-kit/docs/roadmap.md) describes the next steps: semantic search, an MCP server over the brain, organization-wide federation. Each requires an ADR.
