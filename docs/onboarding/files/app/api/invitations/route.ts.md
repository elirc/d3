## 1) What This File Is For
This route manages two invitation concerns:
- accepting an invite via `GET /api/invitations?token=...`,
- creating a new invite via `POST`.

It is a route controller that supports both callback-style acceptance and invitation creation.

## 2) Why This File Matters
This file exposes the two edges of the invitation lifecycle in one place, making it useful to understand trust boundaries:
- one path accepts a token from query string,
- one path creates signed invitation records and sends email notifications through services.

## 3) Key Exports / Main Units
- `GET(req)`: validates token + session then accepts invitation, redirects to onboarding.
- `POST(req)`: validates payload, checks active org, and creates invitation.

## 4) How It Works
`GET` requires:
- token query param,
- authenticated session,
- verified user email.

It parses with `acceptInviteSchema`, calls `acceptInvitation`, then redirects.

`POST` requires signed-in actor with active org, parses email/role, and calls `createInvitation`.

No direct DB writes are made here; all persistence is in service layer.

## 5) How It Connects To Other Files
- `lib/services/invitations.ts` carries token logic and membership creation/acceptance.
- `lib/services/organizations.ts` resolves active org for inviter.
- `lib/validation/schemas.ts` validates input.
- Invitation callback route `app/api/invitations/[token]/route.ts` can also complete acceptance through a user click flow.

## 6) Important Design Choices
- Combined GET/POST in one file keeps invite flow together.
- Redirect vs JSON response is split by flow type.
- Membership acceptance path intentionally depends on user email and active session.

## 7) Things A Junior Dev Should Notice
- Token validation and invitation state checks happen inside service, not route.
- The GET flow silently redirects on success; clients consuming this path should expect a redirect.
- `POST` does not validate role enum locally, only by shared schema.

## 8) Code Review Lens
- correctness risks: token-based acceptance without extra anti-replay checks in this layer.
- edge cases: missing token or missing email results in generic `INVALID_REQUEST`.
- maintainability: adding separate endpoints per action might reduce confusion at API-doc level.
- testability: both paths should be covered separately (callback acceptance and API posting).

## 9) Common Change Scenarios
- Add richer acceptance landing screens:
  - Keep callback and error states explicit.
- Add organization-scoped throttling for invitations:
  - Add rate limiting before service call.
- Add audit event when accepting:
  - Service is already ideal location for consistent audit semantics.

## 10) Suggested Exercises
- Trace GET acceptance with valid and expired token and identify where each branch exits.
- Add an explicit `400` response for invalid token format before service call.
- Compare this acceptance flow to `app/api/invitations/[token]/route.ts` and identify tradeoffs.

## 11) Observed Facts vs Inference
Observed facts:
- GET accepts only via query token plus authenticated email.
- POST writes invitations through `createInvitation`.

Inference:
- The redirect path is chosen to support user-friendly email callback UX.
- Central service use suggests future extension like throttling is expected at route boundary.
