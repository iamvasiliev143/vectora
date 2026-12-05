# 0004. Project Brain as a search layer over canonical knowledge

Status: proposed
Date: 2026-11-30
Deciders: repository owner; council: not convened (framework bootstrap — to be reviewed by the Engineering Council before acceptance)

## Context

Agents must consult the project's memory (decisions, context, lessons, incidents, reports) before deciding. Copying knowledge into a separate store would violate the single-source rule; leaving it scattered makes it unfindable.

## Options

1. A separate knowledge base duplicating ADRs, docs and lessons — easy to query, drifts quickly.
2. An external vector database — semantic search, but new infrastructure, cost and data handling concerns.
3. A repository folder for knowledge without another home (typed entries) plus a zero-dependency search CLI indexing both entries and canonical documents.

## Decision

Option 3. `project-brain/` holds context documents and typed entries (pattern, anti-pattern, lesson, incident, postmortem, reports, releases, design notes) with validated frontmatter; `npm run brain -- query` ranks entries and canonical sources (ADRs, RFCs, glossary, standards, policies, workflows, playbooks, skills, agents) with BM25; `externalSources` allows cross-repository knowledge.

## Consequences

Every agent has one command to consult memory. Entries are reviewed like code. Semantic search, an MCP server over the brain and organization-wide federation are possible later, each via its own ADR.
