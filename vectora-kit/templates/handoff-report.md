# Handoff report

The report goes into the PR description (template — `.github/pull_request_template.md`) or into a task comment. Links to artifacts are handed over, not conversation history.

| Field | What to write |
| --- | --- |
| Task | Link to the issue or task page |
| Result | What was done, in one or two sentences, in terms of the acceptance criteria |
| Changed files | List or link to the diff; a note if the allowed files were exceeded and whose agreement allowed it |
| Evidence of checks | Commands and their outcome: `npm run check` — exit code 0, number of tests; manual checks — steps and result |
| Limitations | What was not done or done partially, and why |
| Open questions | Questions for the owner with links to document lines |
| Independent review | Who reviews: `code-reviewer`; `security-reviewer` — if access, secrets, trust boundaries or invariants are affected |
| Next owner | Who takes the work next |

Results are phrased factually: "test X passes", "conforms to document Y". No judgements like "everything works perfectly".
