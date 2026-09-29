## 1) What This File Is For
This file handles member listing, role retrieval, role transitions, and member removal.

It is a core domain service for team administration.

## 2) Why This File Matters
The file teaches how role governance is enforced in practice:
- role changes are not only UI checks,
- actor roles are checked with `canManageRole`,
- destructive changes clear multiple related records.

## 3) Key Exports / Main Units
- `listMembers(organizationId)`: returns members joined with users and roles.
- `getUserRoleInOrganization(organizationId, userId)`: role lookup.
- `changeMemberRole(actorUserId, organizationId, targetUserId, newRole)`: updates role and writes audit.
- `removeMember(actorUserId, organizationId, targetUserId)`: soft-removes membership and clears related state.

## 4) How It Works
`listMembers` queries memberships with soft-delete filters and org join.

`changeMemberRole` flow:
1. Load actor and target roles.
2. Enforce `canManageRole`.
3. Update membership role.
4. Write membership-change audit snapshot.

`removeMember` flow:
1. Block viewers/members from removal.
2. Prevent removing owners.
3. Soft-delete target membership.
4. Update permission overrides timestamp for target membership.
5. Clear target user’s active organization.
6. Write audit snapshot.

## 5) How It Connects To Other Files
- Consumes `lib/rbac/permissions.ts` for role decisions.
- Calls `lib/services/audit.ts` for audit snapshots.
- Called by `app/api/members/[userId]/route.ts` and `actions/member-actions.ts`.
- Uses `lib/db/guard.ts` for org scoped constraints.

## 6) Important Design Choices
- Role changes and removals are service-guarded in addition to route checks.
- Removal does multiple cleanup steps even after soft-delete to reduce dangling context.

Tradeoff:
- Safer than deleting raw rows.
- More moving parts in one operation require stronger tests.

## 7) Things A Junior Dev Should Notice
- `beforeSnapshot`/`afterSnapshot` are JSON-compatible values for audit trail.
- Soft-delete cleanup updates permission overrides but does not explicitly delete override rows.
- `removeMember` can clear `users.activeOrganizationId` even if member still belongs elsewhere; next request may pick fallback membership.

## 8) Code Review Lens
- correctness risks: role transitions may violate invariants if `canManageRole` assumptions change.
- edge cases: owner removal path is forbidden by explicit check.
- missing validation: role input type expectations are mostly enforced upstream.
- state consistency: active organization clearing and membership deletion order is important.
- testability: role matrix boundaries should be test-covered.

## 9) Common Change Scenarios
- Add bulk role change:
  - Convert method to accept multiple targets and audit as batch.
- Add hard-removal option:
  - Decide retention policy for audit and invitation history.
- Add role change reason field:
  - Expand audit schema and this service update payload.

## 10) Suggested Exercises
- Trace a `removeMember` call and identify all tables affected.
- Check what happens when member removal is called by viewer role.
- Draft one test for “cannot remove owner”.

## 11) Observed Facts vs Inference
Observed facts:
- Removal is soft delete plus cleanup steps.
- Audit events are written for role changes and removals.

Inference:
- Soft-deleted data should still be auditable and potentially recoverable in workflows not shown in this scaffold.
