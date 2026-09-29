## 1) What This File Is For
This file exports `withPermission`, a higher-order helper that wraps server actions with auth and authorization requirements.

It is a security utility for action-style code paths.

## 2) Why This File Matters
Many junior developers implement permission checks inconsistently in each action. This helper reduces duplication by centralizing:
- auth check,
- org context resolution,
- permission decision,
- typed context injection.

## 3) Key Exports / Main Units
- `withPermission(action, resource)`: returns a wrapper function expecting handler.
- `PermissionContext`: actor and organization IDs passed to wrapped handlers.

## 4) How It Works
`withPermission` builds a nested function:
1. Calls `auth()` and verifies `session.user.id`.
2. Resolves active org via `getActiveOrganizationForActor`.
3. Calls `canPerformAction`.
4. Throws:
  - `UNAUTHENTICATED`,
  - `NO_ACTIVE_ORGANIZATION`,
  - `FORBIDDEN`,
  depending on failure.
5. Invokes the handler with `{ actorId, organizationId }` plus original args.

## 5) How It Connects To Other Files
- Imported by server actions (`actions/*`).
- Depends on `lib/auth.ts`, `lib/services/organizations.ts`, and `lib/rbac/permissions.ts`.
- Complements route-layer permission checks for defense in depth.

## 6) Important Design Choices
- Wrapper throws plain `Error` strings for caller-facing error handling.
- Context includes actor + active org, not role.
- No operation-specific resource ID argument is included by default.

Tradeoff:
- Simpler handler signatures for most actions.
- Reduced flexibility for advanced policies requiring resource instance checks.

## 7) Things A Junior Dev Should Notice
- The wrapper does not inspect per-resource ownership.
- Error semantics are generic and should be mapped by callers/UI.
- A handler still must validate payloads; wrapper only gates capability.

## 8) Code Review Lens
- correctness risks: action-level security bypass if wrappers are forgotten.
- edge cases: active org stale/invalid leads to early `NO_ACTIVE_ORGANIZATION`.
- maintainability: standardized pattern should be preferred for new action handlers.
- missing validation: route parameters that change ownership should add explicit checks.

## 9) Common Change Scenarios
- Add support for ownership-aware checks:
  - Extend context to carry target resource IDs when needed.
- Add structured error codes:
  - Replace raw strings with typed error enums or app-specific error class.
- Add audit context:
  - Capture action metadata before handler invocation.

## 10) Suggested Exercises
- Find one action without this wrapper and evaluate if it should use one.
- Wrap a simple action and trace thrown errors through caller flow.
- Propose a wrapper enhancement for resource-scoped RBAC.

## 11) Observed Facts vs Inference
Observed facts:
- Wrapper enforces active org and permission before handler execution.
- It is used by actions, not by route handlers in this scaffold.

Inference:
- Project favors service and route-side checks for APIs, wrapper checks for action surfaces.
