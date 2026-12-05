# Workflow: MCP integration

## Purpose

Build or connect an MCP server with least privilege and an approved ADR.

## Trigger

Agents or the product need a capability exposed via MCP, or a third-party MCP server is proposed.

Keywords: mcp, model context protocol, mcp server, tool server, connect tool.

## Actors

- `ai-engineer` — builds or assesses the server
- `security-architect` — trust boundary
- `security-engineer` — provenance of third-party servers
- `security-reviewer` — review
- `agent-engineer` — wires it into agents
- Human owners — Security Council approval, ADR acceptance

## Inputs

- Capability needed, consumers, data touched.

## Sequence

```mermaid
flowchart LR
  S1["1. Tool design or server assessment"]
  subgraph P2[parallel]
    S2["2. Trust boundary review"]
    S3["3. Provenance (third-party)"]
  end
  S4["4. Security Council"]
  S5["5. Build/configure with tests"]
  S6["6. Security review"]
  S7["7. Grant to agents"]
  S1 --> S2
  S1 --> S3
  S2 --> S4
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
```

| # | Actor | Action | Output | Gate |
| --- | --- | --- | --- | --- |
| 1 | `ai-engineer` | Tool design or server assessment | tool list, permissions | — |
| 2 (A) | `security-architect` | Trust boundary review | threats and mitigations | — |
| 3 (A) | `security-engineer` | Provenance (third-party) | assessment | — |
| 4 | `council-facilitator` | Security Council | council record | Human approves ADR |
| 5 | `ai-engineer` | Build/configure with tests | PR | pre-merge gates: `npm run check` (policies/quality-gates.md) |
| 6 | `security-reviewer` | Security review | PASS/FAIL | Human merge decision — merging to `main` is never done by an agent |
| 7 | `agent-engineer` | Grant to agents | agent and config changes | — |

Steps with the same letter in parentheses run in parallel, in separate sessions and worktrees with disjoint allowed files.

## Parallel execution

Trust boundary and provenance reviews run in parallel (group A).

## Checkpoints

- ADR accepted before any agent gets access.
- Read-only by default; write tools need confirmation parameters.

## Quality gates

- pre-merge gates: `npm run check` (policies/quality-gates.md)
- `vectora-kit/checklists/mcp-review.md`

## Escalation

- Server requires broad credentials → Security Council veto path.

## Outputs and artifacts

- ADR, council record, server or config, tests, updated `.mcp.json` and `.codex/config.toml`, agents, documentation in `vectora-kit/integrations/mcp.md`.
