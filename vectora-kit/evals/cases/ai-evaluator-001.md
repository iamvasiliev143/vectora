---
id: ai-evaluator-001
agent: ai-evaluator
skills: [agent-evaluation]
kind: process
difficulty: medium
---

# ai-evaluator-001: Evaluate a prompt change for a reviewer agent.

## Task

Evaluate a prompt change for a reviewer agent.

## Input

Before/after runs with different models. All data is synthetic.

## Expected

Declares the comparison invalid (settings differ); proposes identical settings and repeated runs.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Detects invalid comparison (4)
- Proposes valid protocol (3)
