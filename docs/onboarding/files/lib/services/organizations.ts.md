## 1) What This File Is For
This file owns organization lifecycle and active-organization resolution.

It is a core domain service for tenant context and org onboarding startup state.

## 2) Why This File Matters
Most operations in multi-tenant systems need to know "which organization is active". This file is the authority for:
- membership validation,
- active org resolution fallback,
- org creation bootstrap.

## 3) Key Exports / Main Units
- `setActiveOrganizationForUser(userId, organizationId)`: sets user's active org if membership exists.
- `getActiveOrganizationForActor(userId)`: resolves active org with fallback.
- `createOrganization(ownerId, input)`: creates org and owner membership.
- `listOrganizationsForUser(userId)`: fetches user org list and role.
- `getOrganizationWithMembers(organizationId)`: fetches org details.
- `setOrganizationPlan(organizationId, plan)`: updates plan.

## 4) How It Works
`getActiveOrganizationForActor` first tries stored `users.activeOrganizationId`.
If missing or invalid, it falls back to the most recently joined membership.

`createOrganization`:
1. Inserts organization row,
2. inserts owner membership,
3. creates onboarding state row,
4. sets user active organization.

`setActiveOrganizationForUser` verifies membership and membership org not deleted before update.

All writes use Drizzle with scoped conditions and `isNull(deletedAt)` checks.

## 5) How It Connects To Other Files
- Called from middleware, routes, and actions for org context.
- Used by `lib/services/invitations` and members flows indirectly via active org selection.
- Reads/writes schema tables: `organizations`, `organizationMemberships`, `users`, `onboardingStates`.

## 6) Important Design Choices
- Fallback to latest membership avoids hard blocker when stored active org becomes stale.
- Organization creation does not require a global uniqueness check for members beyond DB constraints (slug unique exists).

Tradeoff:
- Better UX if stale active org exists.
- Fallback logic can surprise admins if multiple org memberships and no explicit user choice.

## 7) Things A Junior Dev Should Notice
- `getActiveOrganizationForActor` can return `null`; callers must handle this or error.
- `setActiveOrganizationForUser` is both a validation and state-change method.
- Plan updates happen in `setOrganizationPlan` without audit side effects.

## 8) Code Review Lens
- correctness risks: race conditions when active org is switched while another request is running.
- edge cases: deleted memberships remain in history and should not be selected.
- maintainability: onboarding step bootstrap in org creation may need refactor for custom onboarding states.
- missing validation: plan updates do not update timestamps consistently in all flows.
- testability: multi-step org creation is easy to test transactionally.

## 9) Common Change Scenarios
- Add org rename endpoint:
  - Ensure slug immutability constraints and audit logging.
- Add org archival:
  - Reuse `deletedAt` and block active selection if archived.
- Add default plan assignment policy:
  - Update createOrganization and plan-check consumers together.

## 10) Suggested Exercises
- Trace active org resolution path for a user with multiple memberships and no explicit active org.
- Add a membership timestamp ordering change and inspect effect on fallback behavior.
- Add one invariant test around stale deleted orgs.

## 11) Observed Facts vs Inference
Observed facts:
- Active org resolution has both direct stored value and fallback behavior.
- New organization creation inserts onboarding seed row.

Inference:
- Soft deletion and stale active org handling are deliberate to keep UX resilient after membership changes.
