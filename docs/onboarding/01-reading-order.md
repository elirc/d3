## Reading Order

The fastest way to build a mental model is to move from boundaries to core rules, then to workflows.

### Stage 1: Entry and guardrails

- `app/layout.tsx`
- `middleware.ts`
- `lib/auth.ts`

Why first:
These files define how a request enters, who is allowed in, and where org context is required.

After this stage, you should understand:
- Why some routes redirect while others return JSON errors.
- How sessions are attached and how active organization lookup participates.
- The difference between route protection and domain permission checks.

### Stage 2: Domain model and data contracts

- `lib/db/schema.ts`
- `lib/db/index.ts`
- `lib/db/guard.ts`
- `lib/rbac/permissions.ts`
- `lib/rbac/withPermission.ts`

Why this stage:
These are the shared abstractions. Most later bugs and design decisions are about these types and invariants.

After this stage, you should understand:
- Core tables and relationships.
- Why organization scoping appears in most query conditions.
- How role matrix and overrides combine.

### Stage 3: Core services

- `lib/services/organizations.ts`
- `lib/services/invitations.ts`
- `lib/services/members.ts`
- `lib/services/billing.ts`

Why this stage:
These services reveal the business truth; routes are mostly thin orchestration around them.

After this stage, you should understand:
- How membership and role changes are enforced.
- How invitation trust is transformed from token to membership.
- How external billing events influence internal state.

### Stage 4: API boundaries by flow

- `app/api/organizations/route.ts`
- `app/api/invitations/route.ts`
- `app/api/invitations/[token]/route.ts`
- `app/api/members/[userId]/route.ts`
- `app/api/billing/webhook/route.ts`

Why this stage:
These files show how inputs cross the edge of your domain.

After this stage, you should understand:
- Which routes are read/write boundary points.
- Where auth, validation, and permission checks are duplicated by design.
- Where redirects, status codes, and side effects differ by client type.

### Stage 5: Cross-cutting checks and exercises

- Re-read `lib/rbac/permissions.ts` and one route service pair together.
- Re-read `lib/services/invitations.ts` plus `app/api/invitations/[token]/route.ts`.

Suggested tracing exercises:
1. Trace a new org creation end-to-end from `POST /api/organizations` to membership and active org persistence.
2. Trace one invitation acceptance from token issuance to final member insertion and active org update.
3. Trace one Stripe webhook event from raw request body to idempotent DB event row and subscription update.

If a piece is unclear, reread that service and its route handler in the same pass.
