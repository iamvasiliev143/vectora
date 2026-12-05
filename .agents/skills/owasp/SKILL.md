---
name: owasp
description: OWASP standards — Top 10 (web), API Security Top 10, LLM Top 10, ASVS verification levels, Cheat Sheets; mapping findings to categories, verifying requirements with evidence. Use for OWASP-based reviews and audits (OWASP, Top 10, ASVS, API security, LLM security, injection, broken access control).
metadata:
  category: security
---

# OWASP

## Purpose

Check applications systematically against OWASP's community standards.

**Use when:** security reviews, audits, secure design checks.

**Not for:** infrastructure posture.

## Inputs

- Code, configs, threat model, target ASVS level.

## Outputs

- Verification report per requirement or finding list mapped to OWASP categories.

## Read first

- [Project Brain](../../../project-brain/README.md) — `npm run brain -- query "owasp"` for prior decisions, patterns and anti-patterns.
- [Security standard](../../../vectora-kit/standards/security.md)
- [Security report template](../../../vectora-kit/templates/security-report.md)

## Steps

1. **Scope.** Pick standard(s): Top 10 for review, ASVS level for verification, LLM Top 10 for AI features.
   Done when scope agreed.
2. **Verify.** Check each item with evidence (code, test, config).
   Done when each item pass/fail/N/A with evidence.
3. **Prioritize.** Severity by exploitability and impact.
   Done when findings ranked.
4. **Fix guidance.** Point to Cheat Sheet remedies and tests.
   Done when each finding has a fix and a test idea.

## Best practices

- Broken access control first — it is the most common critical.
- Test negative paths (other user's ids).

## Common mistakes

- Checklist theatre without evidence.
- Ignoring API-specific risks (BOLA, mass assignment).

## Example

API Top 10 review: BOLA on `GET /documents/{id}`, mass assignment of `role` in profile update, no rate limit on login.

## Reusable prompt

```text
Apply the OWASP skill (.agents/skills/owasp/SKILL.md).
Context: {{task card or question; links to PRD, ADRs, code paths}}
Constraints: {{approved thresholds, deadlines, allowed files}}
Verify the component against the chosen OWASP standard with evidence and prioritized fixes.
Return: Verification report per requirement or finding list mapped to OWASP categories..
Cite evidence (file:line, command output, source) for every claim; list open questions separately.
```
