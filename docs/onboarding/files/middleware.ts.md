## 1) What This File Is For
This file is the request-level gate for the app. It runs before protected routes and applies auth + organization-level redirection before route handlers run.

It is an entry-point boundary in the runtime. Its main job is to prevent unauthorized access and to keep users on the right org lifecycle path.

## 2) Why This File Matters
`middleware.ts` teaches how a multi-tenant app enforces global invariants early:
- unauthenticated users are redirected or receive 401,
- non-admin users cannot enter admin areas,
- users without an active organization are pushed through onboarding.

For onboarding a junior dev, this file is a practical example of defense-in-depth at the edge.

## 3) Key Exports / Main Units
- `default auth(async (req) => { ... })`: wraps NextAuth and turns middleware into an authenticated handler.
- `config.matcher`: explicit route patterns this middleware runs against.

## 4) How It Works
The middleware defines protected route prefixes and a few explicit exceptions.

1. It checks if current path is webhook or invitation callback and exits early.
2. It checks for authenticated session:
  - API paths get JSON `UNAUTHENTICATED` (401).
  - Page paths redirect to `/signin`.
3. It checks admin routes against a super-admin allowlist.
4. It resolves active org with `getActiveOrganizationForActor`.
5. Without an active org, it redirects to `/onboarding`.

## 5) How It Connects To Other Files
- `lib/auth.ts` provides `auth` session helper.
- `lib/services/organizations.ts` provides active org lookup.
- `lib/security/super-admin.ts` provides super-admin matching.
- All API routes under configured route patterns are first filtered through this boundary.

## 6) Important Design Choices
- Early returns for exceptions (webhooks/invitations) are intentionally lenient.
- Admin paths are blocked at middleware, but services still need robust checks elsewhere.
- Redirect vs JSON behavior intentionally differs for page/API callers.

Tradeoffs:
- Single middleware boundary reduces repeated checks.
- But it can hide route-level bugs if route handlers assume it always ran.

## 7) Things A Junior Dev Should Notice
- `pathname.startsWith` is used against a static route list; adding a new protected route needs this list update.
- `getActiveOrganizationForActor` can be expensive if called on every request; watch for auth path performance.
- Middleware does not enforce all permissions; only high-level boundaries.

## 8) Code Review Lens
- correctness risks: accidentally allowing protected routes due to matcher gaps.
- edge cases: API callbacks that should bypass auth.
- maintainability concerns: coupling to hard-coded route prefixes.
- missing validation: role-based restrictions on admin-only pages rely on middleware + possible route/service logic.
- state consistency: the loop is unconditional, not hypothetical. `/onboarding` is itself in `protectedRoutes` (line 10), and lines 46-47 redirect every protected path to `/onboarding` when the user has no active organization - including `/onboarding`. A signed-in user with no organization can never reach the onboarding page. Fix: skip the active-org check for `/onboarding`.
- runtime: this file imports `getActiveOrganizationForActor` (line 4), which queries PostgreSQL through Drizzle/`pg`. Next 14 middleware runs on the Edge runtime; whether this builds and runs is not verified here - check with `npm run build` before relying on it.
- API callers: a non-super-admin calling `/api/admin/*` gets a redirect to `/dashboard` (lines 40-42), not a 403 JSON response.
- testability: difficult to unit-test this path without integration coverage.

## 9) Common Change Scenarios
- Add a new protected feature page:
  - Update `protectedRoutes` and verify matcher alignment.
- Add a webhook route:
  - Add explicit allowlist branch before auth.
- Change super-admin behavior:
  - Ensure backend admin APIs also still guard against forged sessions.

## 10) Suggested Exercises
- Trace `/dashboard` access as unauthenticated user and as signed-in user without active org.
- Add a new protected API route and check all 3 branches (404 protected, unauthorized, no active org).
- Simulate a wrong active org value in DB and observe middleware behavior.

## 11) Observed Facts vs Inference
Observed facts:
- Middleware checks auth/session and active organization before allowing some paths.
- Admin routes are gated with `isSuperAdminEmail`.
- Webhook and invitation callbacks are explicitly allowed through.

Inference:
- The project assumes middleware-level protections plus route/service checks are both required.
- The protected route list is intended as security control, but still needs audit when new endpoints are added.
