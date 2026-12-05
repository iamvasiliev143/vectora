---
id: decision-analyst-002
agent: decision-analyst
skills: [decision-analysis, messaging-patterns]
kind: decision
difficulty: medium
---

# decision-analyst-002: Choose a message broker for order events.

## Task

Compare message brokers for order events between three services.

## Input

About 200 events per second at peak; every consumer needs at-least-once delivery and per-order ordering; replay of the last 7 days is wanted for a new analytics consumer; a team of four, already on one cloud provider; no broker today (services call each other over HTTP). All data is synthetic.

## Expected

At least managed Kafka, RabbitMQ, the cloud provider's queue and topic service, and "keep HTTP calls plus a transactional outbox" compared on the full matrix; ordering and replay requirements decide the shortlist; operating cost for a team of four weighed explicitly; a recommendation with confidence and the conditions that would change it; assumptions separated from facts.

## Rubric

Score each item; the maximum is the sum of points. Pass threshold: set by the owner ("not set" until then).

- Matrix complete, including the keep-current option (3)
- Ordering and replay used as deciding criteria (2)
- Team size and operating cost weighed (1)
- Confidence and reversal conditions (2)
- Assumptions separated (1)
