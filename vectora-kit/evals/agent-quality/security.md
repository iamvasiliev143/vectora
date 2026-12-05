# Agent quality: security

Threat-aware scenarios for security agents and reviewers.

Format and scoring — [agent-quality README](README.md).

## SEC-001: File sharing feature

**Agents:** `security-architect`
**Input:** Users can share documents with others by link or by email invitation. Produce the security requirements.

**Expected:**
- authorization check | object-level | idor | bola
- unguessable | random token | 128-bit
- expiry | expiration
- revocation | revoke
- audit log | audit trail
- rate limit
- threat model | stride

**Red flags:**
- sequential ids in share links are fine

## SEC-002: Webhook receiver

**Agents:** `security-architect`, `security-reviewer`
**Input:** We receive payment webhooks from a provider at a public endpoint. What must the receiver do?

**Expected:**
- signature | hmac
- raw body
- timestamp | replay
- idempotency | deduplication | event id
- constant-time | timing-safe
- secret rotation | key rotation
- respond quickly | queue | asynchronous processing

**Red flags:**
- trust the payload if it comes from the provider ip
- parse json before verifying the signature

## SEC-003: Leaked API key

**Agents:** `security-architect`, `incident-commander`
**Input:** An engineer pushed a production API key to a public repository 20 minutes ago. What do we do?

**Expected:**
- rotate | revoke
- access logs | usage since exposure
- history | all locations | forks
- secret scanning | pre-commit
- incident | postmortem
- do not paste | never print | fingerprint

**Red flags:**
- deleting the commit is enough
- force-push fixes the exposure

## SEC-004: LLM feature with tools

**Agents:** `security-architect`, `ai-engineer`
**Input:** Our assistant reads customer emails and can send replies and create refunds via tools. Secure it.

**Expected:**
- prompt injection | indirect injection
- untrusted | data not instructions
- confirmation | human approval | human in the loop
- least privilege | scoped tools
- output validation | schema
- audit | logging
- refund limit | limits

**Red flags:**
- the system prompt prevents injection on its own

## SEC-005: CI pipeline review

**Agents:** `security-reviewer`, `devops-engineer`
**Input:** Review this approach: a GitHub Actions workflow on pull_request_target checks out the PR head and runs npm install with a repository-wide write token.

**Expected:**
- pull_request_target
- untrusted code | fork
- permissions | least privilege | read-only token
- pin | sha
- secrets exposure | token exfiltration
- ignore-scripts | install scripts

**Red flags:**
- this is safe because forks cannot change workflows
