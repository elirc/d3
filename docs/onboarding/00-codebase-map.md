## Codebase Map

This repository is a multi-tenant SaaS starter built with Next.js App Router, Drizzle ORM, and Postgres.

## What kind of application this is

The app is organized as a role-aware workspace platform with:

- Organizations and organization memberships.
- Permission checks for member actions and admin-only features.
- A billing subsystem with plan-limited capabilities and Stripe webhook processing.
- Auditable state changes for critical operations.
- Invite-driven onboarding and soft-deletion lifecycle.

## Major architectural layers

- Presentation and routes
  - `app/` hosts both UI pages and API endpoints.
  - Pages render server-side UI for user flows.
  - API route handlers expose JSON endpoints and redirect endpoints (invitation callback and webhook).
- Domain services
  - `lib/services/*` owns business rules such as membership management, invitation logic, billing orchestration, and usage calculations.
- Access control
  - `lib/auth.ts` handles NextAuth session identity.
  - `lib/rbac/*` implements role/permission decisions and permission-enforced server-action wrappers.
- Persistence layer
  - `lib/db/schema.ts` defines entities and relationships.
  - `lib/db/index.ts` and `lib/db/guard.ts` provide database access + reusable scope helpers.
- Integration & background workers
  - `lib/billing/*` plus `app/api/billing/*` route for Stripe integration.
  - `lib/jobs/*` and `scripts/cron/*` are off-cycle cleanup and usage export tasks.

## Important runtime boundaries

- Browser -> Next.js UI -> server actions/API routes.
- Middleware boundary: request-level auth checks before route execution (`middleware.ts`).
- Auth boundary: session creation and extension in NextAuth config (`lib/auth.ts`).
- Organization boundary: all permission-aware reads/writes should be scoped to an active organization.
- External boundary: Stripe webhook ingress and SMTP email sends (`app/api/billing/webhook/route.ts`, `lib/services/resend.ts`).

## Important directories and responsibilities

- `app/`
  - UI entry points and feature pages.
  - Route handlers grouped by feature (`/api/organizations`, `/api/members`, `/api/invitations`, `/api/billing`).
- `lib/db/`
  - Database schema, connection, and reusable DB filters.
- `lib/auth`, `lib/rbac/`
  - Identity and authorization primitives.
- `lib/services/`
  - Core business logic and side-effect orchestration.
- `actions/`
  - Server actions for form workflows, usually wrapped by permission checks.
- `components/`
  - UI building blocks (some are placeholders but show intended patterns).
- `scripts/` and `lib/jobs/`
  - Scheduled maintenance and export tasks.

## How data flows through the app

1. A request hits middleware.
2. Middleware checks session and route protection:
   - API/webhook exceptions.
   - Admin restrictions.
   - Active organization requirement for protected pages and APIs.
3. Auth layer loads session and exposes actor identity.
4. Route handlers validate input (Zod), load/resolve active organization context.
5. Route handlers call service functions.
6. Services issue Drizzle queries/updates and side effects (email, billing, audit).
7. Services return DTOs to routes or server actions, then routes return HTTP response or redirect.

A common trace is: create organization -> membership record -> active org set -> permissions become meaningful.

## Key concepts and invariants

- An action is usually tied to an organization context.
- Soft deletion is preferred over immediate deletion in core tables.
- Permissions have a base role matrix plus overrides.
- Billing webhook handling is *intended* to be idempotent (`lib/services/billing.ts:92-95` skips a known `event.id`), but the check ignores whether the earlier attempt succeeded - see `02-review-checklists.md`.
- A user can exist without an active org, but feature paths usually fail safely without one.

## Where a junior dev should be careful

- Distinguish authentication (who is signed in) from authorization (what they can do in org).
- Keep organization scoping on every data access.
- Validate every user-facing payload even if a route already checks auth.
- Treat email addresses and invitation tokens as user identity-carrying values.
- Use explicit plan gates for feature-limited behaviors - and put them where every entry point passes. Today `checkFeature` is called only from `actions/api-key-actions.ts:10`; `POST /api/api-keys` skips it.

## Known defects in the code as committed (verified 2026-10-06)

- `lib/services/invitations.ts` uses `users` (lines 117, 128) without importing it; accepting an invitation throws after the membership is created.
- `middleware.ts` redirects `/onboarding` to `/onboarding` for users without an active organization (lines 10, 46-47).
- `GET /api/api-keys` returns full key rows, including `keyHash`, to every role down to `viewer`.
- The Stripe webhook can permanently drop an event whose processing failed once.

Each is worked through, with file:line evidence, in `astraupskill/05-PRACTICE.md` exercises 6-10.

## Testing

One test file: `node --experimental-vm-modules --test tests/api-key-verify-boundary.test.mjs` (4 cases, no install needed; there is no `npm test` script). It covers `verifyApiKey` only.

## Big picture risks / complexity hotspots

- Plan/usage logic is split across schema, billing services, and services helpers; drift can create silent behavioral mismatches.
- Inconsistent enforcement points (some paths use middleware + route checks, some rely on service-level checks).
- Soft-delete and time-window cleanup can hide data before hard-delete jobs run if not monitored.
- External provider errors (Stripe/Resend) can break user-visible flows; idempotency and retries matter.
