## 1) What This File Is For
This file manages invitation token lifecycle and membership acceptance.

It combines cryptographic token issuance, DB persistence, email-triggered user enrollment, and audit.

## 2) Why This File Matters
Invites are high-risk flows: they bridge email identity, shared secrets, and membership rights.

This file is central to trust boundary reasoning for onboarding and access control.

## 3) Key Exports / Main Units
- `createInvitationToken(params)`: signs and returns JWS token payload + `jti`.
- `verifyInvitationToken(token)`: validates and decodes token claims.
- `createInvitation(actorUserId, organizationId, email, role)`: checks permission then persists invitation row and sends email.
- `acceptInvitation(token, userId, email)`: validates token and user match, then inserts or updates membership.

## 4) How It Works
`createInvitationToken` uses HS256 JWT with claims:
- `orgId`, `email`, `role`, `jti`,
and 7-day expiration.

`createInvitation`:
1. Enforces `invite` permission.
2. Generates token.
3. Inserts `pending` invitation with `expiresAt`.
4. Looks up org name and sends email.
5. Writes audit event.

`acceptInvitation`:
1. Verifies token claims and email match.
2. Loads pending invitation by `tokenJti`.
3. Checks expiration and membership existence.
4. If already member, updates invitation as accepted and sets actor active org.
5. Else inserts new membership and updates invitation + active org - **but this path is broken as committed**: `users` is used at lines 117 and 128 and never imported (imports are lines 1-8). On the new-member path, the membership insert and the "accepted" update succeed, then line 128 throws `ReferenceError: users is not defined`, so the active org is never set and no audit row is written. The existing-member path fails the same way at line 117, after marking the invite accepted. A runnable proof is in `astraupskill/06-SOLUTIONS-AND-REVIEW.md` (exercise 6).

## 5) How It Connects To Other Files
- Uses `lib/rbac/permissions.ts` for invite creation permission.
- Uses `lib/services/resend.ts` for email delivery.
- Used by both route handlers:
  - `app/api/invitations/route.ts`
  - `app/api/invitations/[token]/route.ts`.
- Writes through `lib/services/audit.ts`.

## 6) Important Design Choices
- Token uses HMAC secret from `INVITATION_TOKEN_SECRET` with fallback `dev-secret`.
- `jti` is persisted in DB for lookup and replay safety.
- Intended idempotent acceptance path for existing members (lines 112-119) avoids duplicate memberships - once the missing import is fixed.
- None of the three writes in acceptance share a transaction, so any failure after the membership insert leaves a consumed invitation.

Tradeoff:
- Secret fallback enables local dev but can silently reduce security in production if misconfigured.
- Accept flow is flexible but should be paired with clear invitation expiry UX.

## 7) Things A Junior Dev Should Notice
- Email mismatch immediately rejects acceptance.
- Existing membership path still consumes invitation and activates org.
- Payload validation is partly done via Zod in calling routes.

## 8) Code Review Lens
- correctness risks: secret misconfiguration fallback to weak default.
- edge cases: token claims role values validated manually against allowed roles.
- missing validation: organization active state is not checked in acceptance flow.
- race conditions: two accept requests could race before one updates status.
- state consistency: accepted invitations should probably be idempotent beyond status updates.

## 9) Common Change Scenarios
- Force one-time token usage semantics:
  - Add DB lock or unique status transition constraints.
- Add organization status guard:
  - Reject invites for deleted/suspended orgs.
- Add invite expiration email reminders:
  - Extend invitation rows with reminder metadata.

## 10) Suggested Exercises
- Trace token issuance -> database insert -> email -> acceptance path.
- Replace fallback secret with required env-only behavior and update docs.
- Simulate acceptance by non-matching email and trace error propagation.

## 11) Observed Facts vs Inference
Observed facts:
- Invalid or expired invitations throw explicit errors.
- Existing members are accepted idempotently via update-only behavior.

Inference:
- The idempotent branch likely supports click-once/auto-accept UX with duplicate email clicks.
