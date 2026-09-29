## 1) What This File Is For
This API route handler is the organization entry surface for listing and creating organizations.

It is a route-level controller focused on request parsing and delegating to domain services.

## 2) Why This File Matters
It is one of the earliest write paths that creates the `organization` entity and automatically seeds initial membership context through services.

For reviewers, this route shows:
- session guarding before service calls,
- direct mapping between HTTP verbs and actions,
- Zod validation for create payloads.

## 3) Key Exports / Main Units
- `GET()`: returns organizations for the signed-in user.
- `POST(request)`: validates org creation payload and creates organization.

## 4) How It Works
`GET` requires a session and returns `listOrganizationsForUser`.

`POST` requires a session, parses JSON with `orgCreateSchema`, then calls `createOrganization`.

On success, it returns a `201` with the created org ID; on missing auth it returns 401.

## 5) How It Connects To Other Files
- Calls `lib/auth.ts` for session resolution.
- Uses `lib/services/organizations.ts` for retrieval and creation.
- Uses `lib/validation/schemas.ts` for input schema.
- Invoked by onboarding and dashboard flows that list/create orgs.

## 6) Important Design Choices
- The route keeps business logic out and pushes it into services.
- It trusts service-layer permissions to enforce deeper constraints.

Tradeoff:
- Simpler route; less duplicate logic.
- Harder to know failure reasons unless service-level errors are mapped to clear response codes.

## 7) Things A Junior Dev Should Notice
- `auth()` is called in each handler; no shared action-level wrapper for API routes.
- The route returns raw DB-backed rows in `GET`.
- `POST` does not include explicit duplicate slug or conflict handling here.

## 8) Code Review Lens
- correctness risks: missing duplicate/validation edge case handling can appear as generic 500s.
- edge cases: slug format constraints already in service-adjacent schema.
- maintainability: adding org metadata will ripple into schema and listing components.
- missing validation: consider explicit handling for conflict responses.
- state consistency: ensure creation side effects (membership, active org) stay atomic if extended.
- testability: easy to mock by stubbing service calls.

## 9) Common Change Scenarios
- Allow org creation from multiple auth sources:
  - Ensure session and active org assumptions are unchanged.
- Add richer org metadata:
  - Update schema, service insert, and serializer.
- Add conflict-specific errors:
  - Handle duplicate slug and return a typed 409-style response.

## 10) Suggested Exercises
- Trace response path for `POST` from request JSON to DB result.
- Simulate unauthenticated and missing required fields to observe failure mode.
- Add one optional field and update end-to-end from schema -> service -> docs.

## 11) Observed Facts vs Inference
Observed facts:
- `GET` requires auth and calls `listOrganizationsForUser`.
- `POST` validates using `orgCreateSchema` and calls `createOrganization`.

Inference:
- Higher-level UI probably expects list ordering by schema/service behavior rather than response transformation.
- Org creation currently returns only the ID and relies on consumers to refresh state.
