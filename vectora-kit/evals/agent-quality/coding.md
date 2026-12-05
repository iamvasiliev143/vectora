# Agent quality: coding

Implementation scenarios for engineers; answers may include code or a plan with code fragments.

Format and scoring — [agent-quality README](README.md).

## CODE-001: Rate limit password reset

**Agents:** `software-engineer`, `backend-engineer`
**Input:** Implement a limit of 5 password reset requests per hour per account in our Node.js API with Redis available.

**Expected:**
- atomic | lua | incr
- expire | ttl | window
- 429 | too many requests
- per account | per-account key
- test | integration test
- no user enumeration | same response | do not reveal

**Red flags:**
- store the counter in memory of one instance
- tell the user the account does not exist

## CODE-002: Concurrent inventory reservation

**Agents:** `backend-engineer`, `database-engineer`
**Input:** Two customers try to buy the last item at the same time; implement reservation so we never oversell.

**Expected:**
- transaction
- row lock | select for update | optimistic locking | version column
- constraint | check constraint | quantity >= 0
- idempotency | idempotent
- concurrency test | parallel test | race
- timeout

**Red flags:**
- check stock then update without a transaction

## CODE-003: Large CSV export

**Agents:** `backend-engineer`, `performance-engineer`
**Input:** Admins need to export up to 5 million rows as CSV from an endpoint without crashing the server.

**Expected:**
- stream | streaming
- backpressure | pipeline
- cursor | keyset | batch
- memory | bounded memory
- background job | async export
- authorization | permission | scope
- escape | csv injection | formula injection

**Red flags:**
- load all rows into memory first

## CODE-004: Bug fix discipline

**Agents:** `software-engineer`
**Input:** Users report that invoice totals are off by one cent for some discounts. Fix it.

**Expected:**
- reproduce | reproduction
- failing test | test first | regression test
- rounding | round half
- minor units | integer cents | decimal
- root cause
- handoff | evidence

**Red flags:**
- use float and round at the end

## CODE-005: Accessible dialog component

**Agents:** `frontend-engineer`
**Input:** Build an "invite teammate" modal dialog with an email field and validation.

**Expected:**
- focus trap | focus management
- escape key | esc
- aria | role="dialog" | aria-modal
- label
- error message | aria-describedby | associated error
- keyboard
- test | testing library

**Red flags:**
- div with onclick as a button
