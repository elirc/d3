## 1) What This File Is For
This route handles member administration within the active organization: changing a member role and removing a member.

It is a protected API route controller with two write verbs (`PATCH`, `DELETE`).

## 2) Why This File Matters
It demonstrates how route-level permission checks map to concrete mutation actions, including:
- role-based gating for sensitive operations,
- prevention of self-modification,
- delegated service-level enforcement.

## 3) Key Exports / Main Units
- `PATCH(req, { params })`: change target member role.
- `DELETE(_req, { params })`: remove member.

## 4) How It Works
Both handlers:
- require session and active organization,
- enforce `manage_members` on `member` resource via `canPerformAction`,
- validate/parse `role` in `PATCH`,
- block self-targeted changes,
- call `changeMemberRole` or `removeMember`.

No DB calls happen directly in this file; it delegates to service functions.

## 5) How It Connects To Other Files
- `lib/auth.ts`: session resolution.
- `lib/services/organizations.ts`: active organization resolution.
- `lib/rbac/permissions.ts`: authorization check.
- `lib/services/members.ts`: mutation and audit routines.
- Invoked by UI actions in `components/org/MemberTable.tsx` when those components are used.

## 6) Important Design Choices
- Permission check is done both by helper function and service internal checks.
- Route keeps validation inline for role presence in `PATCH`.

Tradeoff:
- Route-level and service-level checks reduce privilege escalation risk.
- More checks means duplicated logic and potentially inconsistent error messages.

## 7) Things A Junior Dev Should Notice
- `params` userId path param is trusted after auth; service still validates membership context.
- `PATCH` allows any string role in body unless service layer rejects invalid structure (`role` not validated by Zod here).
- Both operations return `{ ok: true }` on success with no response body payload.

## 8) Code Review Lens
- correctness risks: body validation for role should be stricter in this file or delegated service.
- edge cases: removing the last owner or active actor’s target can break workflows.
- maintainability: centralizing role-schema validation would avoid divergence across routes.
- missing validation: role enum enforcement and payload shape.
- state consistency: role changes may have immediate permission side effects requiring re-read on client.
- testability: easy to unit test expected error paths with mocked services.

## 9) Common Change Scenarios
- Add explicit role schema validation:
  - Update route and ensure service receives typed enum.
- Add audit metadata in route response:
  - Include actor/target identifiers for traceability.
- Add soft restriction on removing owner:
  - Coordinate with service-level constraints in `removeMember`.

## 10) Suggested Exercises
- Trace a valid `PATCH` for role escalation and identify where override logic can block it.
- Submit `DELETE` for self user and confirm explicit rejection path.
- Follow one request through middleware and route to service return path.

## 11) Observed Facts vs Inference
Observed facts:
- Both handlers use `manage_members` permission check and active org checks.
- Self-change and self-remove are blocked with explicit errors.

Inference:
- Role body validation is only partially enforced in this layer; full validation likely assumed in services/ui.
- Response shape is minimal to keep client handling simple.
