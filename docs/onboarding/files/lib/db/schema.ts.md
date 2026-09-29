## 1) What This File Is For
This file defines the database schema for users, organizations, memberships, invitations, permissions, billing, usage, audit, API keys, and security artifacts.

It is a central domain model and contract document for the entire repository.

## 2) Why This File Matters
Almost every service and route behavior depends on table shapes defined here.

This is the primary source of truth for how the app reasons about:
- tenancy (`organizationId` scoping),
- soft-deletion (`deletedAt`),
- permission overrides,
- event/audit history,
- billing state and usage snapshots.

## 3) Key Exports / Main Units
- Enums: `orgRoleEnum`, `orgPlanEnum`, `orgStatusEnum`, `orgInvitationStatusEnum`, `auditActionEnum`, `stripeWebhookStatusEnum`.
- Core tables: `users`, `organizations`, `organizationMemberships`, `organizationInvitations`, `permissionOverrides`, `apiKeys`, `auditEvents`, `organizationSubscriptions`, `usageEvents`, `usageMeters`, `stripeWebhookEvents`, `onboardingStates`, `impersonationSessions`, plus auth adapter tables.
- Relationship declarations via `relations(...)`.

## 4) How It Works
The file uses Drizzle table builders with typed columns:
- UUID PKs and FKs define referential structure.
- `defaultNow`, `isNull`, and `default` values set defaults for many lifecycle fields.
- Enums constrain critical state transitions.

Relations provide convenience query shape when using `db.query`.

## 5) How It Connects To Other Files
- Consumed by all services for typed table references.
- Imported by `lib/db/index.ts` and by route/services queries.
- Works with migrations generated from this schema via Drizzle tooling.

## 6) Important Design Choices
- Soft deletion columns are included on many operational tables.
- Invitation records store token JTI and email snapshots for identity checks.
- Subscription plan and webhook tables model external billing lifecycle.

Tradeoff:
- Single large schema file is easy to navigate early but can become crowded as features grow.

## 7) Things A Junior Dev Should Notice
- Many tables duplicate timestamps with slightly different semantics (`createdAt`, `updatedAt`, `deletedAt`).
- `permission_overrides` can override role matrix behavior, creating an additional authorization layer.
- `stripeWebhookEvents` stores raw payload JSON (`jsonb`) enabling replay debugging.

## 8) Code Review Lens
- correctness risks: missing constraints on unique composite pairs (e.g., active membership per org/user) can allow invalid states.
- edge cases: soft-deleted records still join unless scope filters are consistently applied.
- maintainability: schema drift risk if service assumptions exceed DB constraints.
- missing validation: enum widening requires both schema and service updates.

## 9) Common Change Scenarios
- Add a new plan-tier field:
  - Update table, service logic, and any plan-check code together.
- Add invitation expiration reason:
  - Add metadata column and update acceptance flow accordingly.
- Add API key rotation history:
  - Introduce new table or add event snapshots.

## 10) Suggested Exercises
- Trace foreign keys around `organizationMemberships` and map cascade implications.
- Identify tables with soft-delete and reason about default queries that must apply org+deleted filters.
- Add a migration mentally and list every service that would need updating.

## 11) Observed Facts vs Inference
Observed facts:
- Most business tables include soft-delete markers.
- The schema is built for multi-tenancy via explicit organization IDs on scoped tables.

Inference:
- The app expects service/query utilities to enforce tenant scope even where FK constraints alone do not.
- Soft-deletion implies retention expectations and periodic cleanup workflows.
