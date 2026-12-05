# Checklist: MCP review

Owner: `security-reviewer` · Used in: mcp-integration workflow

## When to use

Building, connecting or upgrading any MCP server.

## Checklist

### Provenance

- [ ] Source, maintainer and version pinned and verified.
- [ ] ADR proposed; Security Council recommendation recorded.

### Permissions

- [ ] Tools listed with scopes; read and write separated; least privilege.
- [ ] Destructive tools require explicit confirmation parameters.
- [ ] Tokens scoped, stored as secrets, never in arguments.

### Behaviour

- [ ] Tool descriptions reviewed for hidden instructions.
- [ ] Tool outputs with external content labelled as untrusted.
- [ ] Inputs validated by schema; outputs paginated and bounded.

### Operations

- [ ] Network egress understood; local servers sandboxed.
- [ ] Tests with real MCP clients including adversarial content.
- [ ] `vectora-kit/integrations/mcp.md` updated.

## Evidence

MCP review notes linked from the ADR and the PR.
