## 1) What This File Is For
This route receives and validates Stripe webhook events.

It is an event-driven runtime boundary for external billing provider integration.

## 2) Why This File Matters
Webhook handlers are one of the most failure-prone parts in SaaS apps:
- signatures must be validated,
- events can repeat,
- side effects must be safe under replay.

This file is short but critical because it gates all Stripe state synchronization.

## 3) Key Exports / Main Units
- `POST(req)`: verifies signature, parses Stripe event, dispatches to `handleStripeWebhookEvent`, returns JSON status.

## 4) How It Works
The handler:
1. Returns `501` when Stripe is not configured.
2. Requires `stripe-signature` header.
3. Reads raw request body via `req.text()`.
4. Verifies signature with `stripe.webhooks.constructEvent`.
5. Delegates event handling to billing service and returns result.
6. Returns `400` on signature failure.

## 5) How It Connects To Other Files
- `lib/services/billing.ts`: event processing and persistence logic.
- `next/headers`: accesses request headers in route handler context.
- This endpoint is usually configured in Stripe dashboard as webhook target.

## 6) Important Design Choices
- Explicit early return if Stripe key is absent to fail fast.
- Raw text body is used to satisfy webhook signature verification requirements.

Tradeoff:
- Simpler handler, but little local audit logging.
- Trusts service layer for event type branching and data safety.

## 7) Things A Junior Dev Should Notice
- Webhooks are stateful integration seams even if the handler seems stateless.
- Duplicate events are handled by service idempotency, not in this file.
- Any parsing error maps to the same signature failure response.

## 8) Code Review Lens
- correctness risks: environment variables misconfiguration causing silent billing drift.
- edge cases: payload size/encoding issues with raw body.
- missing validation: event type-specific schema validation should exist deeper in service.
- race conditions: concurrent webhook deliveries may attempt same upsert.
- error handling: broad catch (lines 18-20) hides all non-signature failures behind the same `400 Invalid signature`. Combined with the service recording the event as `received` before processing (`lib/services/billing.ts:97-102`) and treating any existing row as a duplicate (line 95), a processing failure followed by Stripe's retry silently drops the event.
- configuration: `STRIPE_WEBHOOK_SECRET ?? "dev"` (line 15) means a missing secret does not fail loudly; signatures simply never match.

## 9) Common Change Scenarios
- Add event replay endpoint for local testing:
  - Keep signature verification behavior in test-only mode.
- Add event metrics:
  - instrument successful/failed event IDs with type labels.
- Add strict event allowlist:
  - reject unknown events explicitly in route or service.

## 10) Suggested Exercises
- Trace `customer.subscription.updated` path from webhook event to DB row through billing service.
- Simulate invalid signature and verify response status.
- Add a second unknown event type and decide whether to ignore or log as warning.

## 11) Observed Facts vs Inference
Observed facts:
- This file only validates and dispatches; no direct DB writes.
- Missing header or invalid signature returns 400.

Inference:
- The route assumes Stripe client config and verification are the critical trust boundary.
- Operational observability should likely be added at service level for operational safety.
