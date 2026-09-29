## 1) What This File Is For
This file defines role permissions for the multi-tenant model and provides authorization queries.

It is a domain authorization module.

## 2) Why This File Matters
It captures two key design ideas:
- baseline role-based permissions,
- explicit overrides per membership.

For code review training, this file shows where authorization intent is declared versus enforced.

## 3) Key Exports / Main Units
- `canPerformAction(input)`: checks role matrix + overrides.
- `canManageRole(actorRole, newRole, targetRole)`: governs safe role transitions.
- Types: `OrgRole`, `PermissionResource`, `PermissionAction`, `PermissionInput`.
- `basePermissionMatrix`: declarative role/action table.
- `roleRank`: simple hierarchy used in role change decisions.

## 4) How It Works
`canPerformAction`:
1. Loads membership for user + org (excluding deleted memberships).
2. Checks base matrix for allowed action/resource.
3. Loads latest matching permission override if present.
4. Returns override result if found, otherwise role-based result.

`canManageRole`:
- forbids creating/removing owners except by owner actor,
- requires actor rank greater than current target role.

## 5) How It Connects To Other Files
- Used by routes (`app/api/*`) and wrappers (`lib/rbac/withPermission.ts`).
- Uses `lib/db/guard.ts` for scoped queries.
- Uses role definitions from DB schema (`orgRoleEnum` values).

## 6) Important Design Choices
- Combination of coarse matrix plus fine-grained override supports startup simplicity and later policy tuning.
- Overrides are scoped to membership and organization; latest update wins.

Tradeoff:
- More flexible than strict role-only matrix.
- More state to reason about in security reviews.

## 7) Things A Junior Dev Should Notice
- `orgScopeWhere` is used at query layer but does not enforce action-level ownership semantics.
- `PermissionAction` and `PermissionResource` are literal unions but runtime role matrix values should stay in sync.
- `and` query uses `isNull(organizationMemberships.deletedAt)` for active members.

## 8) Code Review Lens
- correctness risks: missing matrix entries are silent denies (secure by default).
- edge cases: override rows for deleted memberships should be ignored (not always explicit elsewhere).
- maintainability: if resources grow, this matrix can become a permission policy debt hotspot.
- testability: matrix branch coverage is critical for confidence.

## 9) Common Change Scenarios
- Add a new resource and action:
  - Extend union types, matrix entries, and call sites together.
- Tighten owner safeguards:
  - Add additional checks where ownership is a sensitive target.
- Audit override write path:
  - Ensure only allowed actors can create overrides (currently no dedicated endpoint shown).

## 10) Suggested Exercises
- Map each `PermissionResource` to every route that uses it.
- Propose one safe role matrix change for "viewer can view usage only."
- Add a test table for `canManageRole` boundary cases.

## 11) Observed Facts vs Inference
Observed facts:
- Permission checks currently use role + optional override.
- Overrides can both allow and deny (`allowed` boolean).

Inference:
- Overrides likely support per-user exceptions without exploding role matrix size.
