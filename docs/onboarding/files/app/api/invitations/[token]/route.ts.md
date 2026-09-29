## 1) What This File Is For
This is the direct invitation callback endpoint used by emailed links (`/api/invitations/:token`).

It redirects users into dashboard flow after acceptance.

## 2) Why This File Matters
It is the external callback boundary where trust moves from email-supplied token to active session user identity.

For onboarding, this file shows how redirect-based flows handle unauthenticated users by stashing next URL intent.

## 3) Key Exports / Main Units
- `GET(_request, { params })`: accepts token param, requires signed-in email session, calls service, then redirects.

## 4) How It Works
Flow:
1. Resolve user session.
2. If no `session.user.email`, redirect to `/signin` with `next=/api/invitations/<token>`.
3. If authenticated, call `acceptInvitation` with token, actor ID, and session email.
4. Redirect to `/dashboard`.

Errors are not caught locally; service errors bubble to platform default behavior.

## 5) How It Connects To Other Files
- `lib/services/invitations.ts` performs token verification and membership updates.
- `lib/auth.ts` provides session.
- Works with `lib/services/invitations.ts` and complements `app/api/invitations/route.ts`.

## 6) Important Design Choices
- URL token in route params (not body/query) for a clean callback style.
- Strict redirect behavior keeps UX flow simple.

Tradeoff:
- User gets less explicit API-like feedback on failure.
- Simpler endpoint for email link click-through.

## 7) Things A Junior Dev Should Notice
- Redirect URL includes encoded token for sign-in handoff.
- No local try/catch means errors depend on framework error boundaries.
- Session email is mandatory for acceptance; email mismatch is rejected by service logic.

## 8) Code Review Lens
- correctness risks: malformed token format handling is delegated to service.
- edge cases: invalid `NEXT_PUBLIC_APP_URL` can mis-redirect.
- maintainability: no observability in this endpoint for acceptance failures.
- missing validation: malformed or missing token can produce generic errors.

## 9) Common Change Scenarios
- Add failure UI redirection page:
  - Catch and map invitation errors to friendly states.
- Track invite acceptance metrics:
  - Add explicit logging or audit metadata before redirect.
- Reduce token leakage:
  - Redact token in logs and analytics events.

## 10) Suggested Exercises
- Follow sign-up path starting from email link through redirect and dashboard entry.
- Simulate missing session; confirm next URL is encoded correctly.
- Compare this callback pattern to callback routes in other auth flows if present.

## 11) Observed Facts vs Inference
Observed facts:
- This file only has a `GET` handler and always redirects on success.
- It delegates all token validation to `acceptInvitation`.

Inference:
- The route intentionally prioritizes UX over verbose error APIs.
- Any richer acceptance telemetry likely belongs in invitation service.
