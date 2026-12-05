# Checklist: Repository audit

Owner: `code-reviewer` · Used in: periodic repository health audit

## When to use

Quarterly, before adopting a repository, or after major reorganizations. Each dimension is scored 0–4 with evidence (0 absent, 2 partial, 4 exemplary).

## Checklist

### Structure and docs

- [ ] README explains purpose, setup and commands; AGENTS.md is current.
- [ ] Every framework directory has a README; `npm run check:framework` passes.

### Tests and gates

- [ ] Gates configured for lint, format, types, tests; none "not configured".
- [ ] Flaky test rate known and low.

### Dependencies

- [ ] Dependencies fresh; no critical vulnerabilities; lockfile committed.

### Security

- [ ] Branch protection and required checks enabled.
- [ ] Secret scanning enabled; no secrets in history.

### Ownership

- [ ] Code ownership mapped; CODEOWNERS for sensitive paths.

### Agent readiness

- [ ] Active profile fits the project; core agents have eval cases.
- [ ] Project Brain context documents filled in and current.

## Evidence

Audit report with scores per dimension, evidence and top actions; trend versus the previous audit.
