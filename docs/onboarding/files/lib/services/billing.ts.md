## 1) What This File Is For
This service coordinates Stripe checkout/session creation, billing portal sessions, webhook handling, and usage export to Stripe metered billing.

It is the integration boundary between internal subscription state and external billing events.

## 2) Why This File Matters
Billing logic is where business state becomes external financial state.

This file is essential for understanding:
- idempotent event handling,
- plan transitions,
- where to add observability for failed provider calls.

## 3) Key Exports / Main Units
- `createCheckoutSession(organizationId, plan, returnUrl, userId)`: creates checkout session and audits plan change.
- `createBillingPortalSession(organizationId, actorUserId, returnUrl)`: creates portal session URL.
- `handleStripeWebhookEvent(event)`: idempotent event recorder and subscription state upsert/delete.
- `flushUsageToStripe(billingPeriodStart, billingPeriodEnd)`: emits meter events and marks buckets as reported.
- internal `getStripe()`: lazy singleton Stripe client builder.

## 4) How It Works
`createCheckoutSession`:
1. validates Stripe config and org.
2. maps `plan` to Stripe price ID env vars.
3. creates checkout session with org ID as client reference.
4. stores customer ID if newly issued.
5. audits billing state transition.

`handleStripeWebhookEvent`:
1. checks for existing event ID (idempotency).
2. inserts raw event row with `received` status.
3. on subscription created/updated, inserts or upserts `organization_subscriptions`.
4. on subscription deleted, removes subscription row.
5. marks event `processed`.

`createBillingPortalSession` requires known customer ID and returns portal URL.

`flushUsageToStripe` loops org usage rows and emits three meter events per org.

## 5) How It Connects To Other Files
- Used by route handlers (`app/api/billing/checkout/route.ts`, `app/api/billing/portal/route.ts`, webhook route).
- Uses `lib/services/usage.ts` snapshots and `lib/services/audit.ts`.
- Depends on billing schema tables (`organizations`, `organizationSubscriptions`, `stripeWebhookEvents`, `usageMeters`).

## 6) Important Design Choices
- Lazy singleton Stripe client avoids re-instantiation.
- Event rows are recorded before processing to support retry safety.
- Subscription upsert by Stripe subscription ID handles repeated updates.

Tradeoff:
- Idempotency is at event-level by row existence, not transactional across all side effects. The row is inserted with status `received` before processing (lines 97-102), and the duplicate check (lines 92-95) does not look at status - so an event whose processing failed is treated as already handled on retry.
- Plan inference from stripe price nickname is brittle.

## 7) Things A Junior Dev Should Notice
- `STRIPE_PRICE_*` env missing yields a business error path.
- Some branches return `PLAN_PRICE_NOT_CONFIGURED` or `NO_STRIPE_CUSTOMER`.
- `flushUsageToStripe` assumes org snapshot rows include customer IDs and numeric values.
- Plan detection uses plan name strings from Stripe object and may change if product naming changes.

## 8) Code Review Lens
- correctness risks: race on event handling if concurrent webhooks process same subscription update.
- edge cases: deleted organization with active subscription may leave inconsistent rows.
- missing validation: event payload schema not validated beyond type assertions.
- state consistency: webhook processing and usage reporting can drift if subscription is paused/cancelled.
- testability: external calls should be mocked to keep tests stable.

## 9) Common Change Scenarios
- Add explicit event replay dead-letter handling:
  - Store structured failures and reason codes in webhook table.
- Add plan-catalog abstraction:
  - Stop mapping plan from Stripe nickname and use product/price metadata.
- Add monthly usage reconciliation:
  - Compare local buckets with provider totals before flushing.

## 10) Suggested Exercises
- Trace one `customer.subscription.updated` webhook through DB and identify all touched rows.
- Add a retry-safe idempotent lock around processing branch and discuss when it helps.
- Simulate a missing Stripe customer and observe `NO_STRIPE_CUSTOMER`.

## 11) Observed Facts vs Inference
Observed facts:
- Webhook handler writes `received` then `processed` state in `stripeWebhookEvents`.
- Subscription rows are updated via upsert and deleted for `subscription.deleted`.

Inference:
- Billing correctness depends on stable Stripe product metadata; plan naming assumptions should be made explicit.
