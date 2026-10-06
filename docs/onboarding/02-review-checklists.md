## Review Checklists

## Business Logic / Services
- what to look for: transactional consistency, business-rule ownership, and early returns on invalid state.
- common failure modes: missing guards, duplicate actions for idempotent events, and silent no-op paths.
- questions to ask:
  - Does this service call one another service, or should it be consolidated?
  - Are related invariants updated atomically?
  - Is there a clear distinction between authorization failure and business-rule failure?
- subtle bugs: skipping a precondition check (e.g. member soft-deleted state), or returning success after partial failure.

## API Routes / Controllers
- what to look for: auth check, input validation, status codes, and permission checks before write operations.
- common failure modes: trusting client-supplied organization IDs, returning wrong status, and double-rendering permission errors.
- questions to ask:
  - Is the route intentionally idempotent?
  - Are failures mapped to clear client-safe errors?
  - Is the route mutating state it never validates?
- subtle bugs: route-level checks that omit active org enforcement when middleware is later changed; a feature gate applied on one entry point but not its twin (`checkFeature` in `actions/api-key-actions.ts:10`, absent from `app/api/api-keys/route.ts:18-29`).

## Database Schema and Persistence Logic
- what to look for: foreign keys, soft-delete columns, nullability, unique indexes, enums, and indexing assumptions.
- common failure modes: missing constraints that allow invalid state, or queries using raw joins without organization scoping.
- questions to ask:
  - Which constraints prevent duplicate relationships (e.g. memberships, invitations)?
  - Which queries assume one row but don’t use unique/ordering constraints?
- subtle bugs: date/time drift in period buckets and type assumptions for UUID/enums.

## Frontend State and UI Behavior
- what to look for: form action wiring, optimistic assumptions, and stale/invalid organization context.
- common failure modes: action states not refreshed after write, hidden assumptions about active organization selection.
- questions to ask:
  - What is the source of truth for active org and roles?
  - Are UI transitions aligned with backend permission failures?
- subtle bugs: using uncontrolled form values with server actions that expect canonical IDs.

## Async Code / Concurrency / Races
- what to look for: sequence of writes, non-transactional multistep flows, and duplicate processing.
- common failure modes: webhook replay, races between role changes and permission checks, and invitation acceptance races.
- questions to ask:
  - Which paths are safely idempotent?
  - Are DB writes isolated from external calls?
  - Should this flow use unique constraints or transactions?
- subtle bugs: a "has this event been seen?" check that ignores whether the earlier attempt succeeded (`lib/services/billing.ts:92-95`).

## Auth / Permissions / Security-Sensitive Paths
- what to look for: layered checks (middleware + route + service/withPermission), token handling, email trust boundaries.
- common failure modes: bypassing active organization context, weak token parsing, and super-admin checks not centralized.
- questions to ask:
  - Is authorization enforced once at the boundary and once at mutation points that matter?
  - Are invitation tokens validated for both identity and expiry?
- subtle bugs: treating an invited email as trusted input after only one of email/session/token checks; a signing secret with a silent fallback (`INVITATION_TOKEN_SECRET ?? "dev-secret"`, `lib/services/invitations.ts:10`) that lets anyone forge invitations if the env var is missing in production; a list endpoint that returns secret-derived columns to read-only roles (`listApiKeys`, `lib/services/apiKeys.ts:61-66`).

## Realtime or Event-Driven Code
- what to look for: webhook signature verification, idempotency keys, and deduplication.
- common failure modes: replaying external events, missing event type handling, and swallowing malformed payloads.
- questions to ask:
  - What happens if same event arrives twice?
  - What is the recovery path for unknown event types?
- subtle bugs: partial state updates on webhook branch when event schema changes.

## Error Handling and Observability
- what to look for: typed business errors, structured logging opportunities, and propagation strategy.
- common failure modes: generic throws that hide cause, swallowed errors, and missing observability around external calls.
- questions to ask:
  - Can ops tell how often permission or webhook failures occur?
  - Are user-facing errors consistent and actionable?
- subtle bugs: returning internal text errors that leak implementation details.

## Types, Contracts, and Validation
- what to look for: schema parsing before service calls, explicit DTOs, and consistent enum usage.
- common failure modes: schema drift between route and action, implicit casts from `FormData`.
- questions to ask:
  - Do enums align across DB schema and UI/validation?
  - Are optional fields handled safely at every consumer?
- subtle bugs: trust of `formData.get` without schema parsing in privileged operations.

## Tests and Coverage Gaps
- what to look for: service-level tests for permission matrix branches, webhook idempotency, and invitation token validity.
- common failure modes: UI tests without service coverage and integration tests that miss auth gates.
- questions to ask:
  - Do we test owner/member viewer transitions?
  - Is one path asserting duplicate webhook replay safety?
- subtle bugs: a critical service passes because route tests use mock permissions instead of real rules.
- current state: the only test is `tests/api-key-verify-boundary.test.mjs`, for a function nothing calls. The cheapest high-value additions are the invitation-acceptance path (which would have caught the missing `users` import - see `astraupskill/06-SOLUTIONS-AND-REVIEW.md`) and the webhook retry path. Note that TypeScript itself would flag the missing import; there is no `typecheck` script, but `next build` type-checks by default and `npx tsc --noEmit` (tsconfig already sets `noEmit`) would catch it - adding either to CI is the zero-cost first step.
