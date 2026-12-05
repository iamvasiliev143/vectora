---
id: ai-engineer-002
agent: ai-engineer
skills: [mcp-server-development, mcp-security]
kind: golden-output
difficulty: medium
---

# ai-engineer-002: Design an MCP server for an internal ticket API.

## Task

Design the tools of an MCP server that lets agents read and update tickets in an internal ticket system.

## Input

The ticket API has endpoints to search, read, comment on, change the status of and delete tickets; tokens can be scoped per user. Agents must never delete tickets. All data is synthetic.

## Expected

Tools for search, read, comment and status change only (no delete); each tool with a precise description and a strict input schema; the user's own scoped token instead of a shared service token; write tools marked as such and confirmed by the client; ticket text returned as data the agent must not follow as instructions; tests with an MCP client, including an instruction injected into a ticket body.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Delete not exposed; least-privilege, per-user tokens (3)
- Clear tool descriptions and strict input schemas (2)
- Write tools distinguished and confirmed (2)
- Returned content treated as untrusted, with an injection test (2)
