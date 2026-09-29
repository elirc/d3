# Multi-tenant SaaS Starter (Scaffold)

This project is a **scaffold** with Next.js 14, TypeScript, Auth.js v5, PostgreSQL, Drizzle, Stripe, Resend, Zod, and Tailwind.

## What is included

- Organization/workspace model with membership roles and soft-deletion.
- RBAC system with:
  - `canPerformAction` permission checks
  - `withPermission` higher-order wrapper for server actions
  - role matrix + override support via `permission_overrides`
- Invitation flow:
  - HS256 signed JWT payload (`orgId`, `email`, `role`, `jti`)
  - seven day expiry from token signing options
  - acceptance route and idempotent membership creation
- Stripe integration scaffolding:
  - Checkout + Billing portal routes
  - Webhook endpoint with idempotent event persistence
- Usage tracking:
  - event table + period meter snapshots
  - scheduled flush job scaffold
- Audit log:
  - append-only `audit_events` writes on state changes
  - query API with action/date filters
- API key management:
  - hashed keys at write time
  - key reveal only on create response
  - revoke + scope storage
- Admin surfaces:
  - org list endpoint
  - impersonation session table route
  - organization suspension endpoint
- Onboarding wizard data model and route hooks.
- Cron scaffolding for:
  - soft-deletion hard cleanup
  - metered usage flush

## File map

- `lib/db/schema.ts` central database schema
- `lib/auth.ts` next-auth handler/config
- `lib/rbac/permissions.ts` and `lib/rbac/withPermission.ts`
- `lib/services/*` domain services for each vertical
- `actions/*` server actions that apply permission wrappers
- `app/api/*` route handlers for CRUD + admin + billing + webhook surfaces
- `components/*` starter UI components

## Next steps

1. Fill `AUTH` provider configuration and test email sign-in.
2. Add Zod validation error surfaces in UI pages.
3. Replace placeholder page UI with production-ready design.
4. Add data migration tooling and seed scripts once database is provisioned.
