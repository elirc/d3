## 1) What This File Is For
This file configures authentication using NextAuth (email provider), database session storage, and JWT/session enrichment.

It defines shared auth primitives (`auth`, `handlers`, `signIn`, `signOut`).

## 2) Why This File Matters
Almost every protected flow depends on this file for identity.

It also demonstrates where user identity is extended with active organization context (`session.user.activeOrganizationId`), which becomes important for multi-tenancy.

## 3) Key Exports / Main Units
- `authConfig`: full NextAuth configuration.
- `auth`, `handlers`, `signIn`, `signOut`: exported from NextAuth initialization.
- `Session` and `JWT` module augmentations adding `userId` and `activeOrganizationId`.

## 4) How It Works
Auth is configured with:
- `DrizzleAdapter` for storage in the local schema.
- Email provider that sends sign-in links through `sendInviteEmail`.
- JWT session strategy with one-week max age.

During `jwt` callback:
- It adds `token.userId` from `user` object.
- It looks up the user row to refresh `activeOrganizationId`.

During `session` callback:
- It copies these fields into `session.user` for downstream consumers.

Pages are customized to `/signin` and `/auth/error`.

## 5) How It Connects To Other Files
- Uses `lib/db/index.ts` for queries and `lib/db/schema.ts` for user columns.
- Uses `lib/services/resend.ts` for link email sending.
- Imported by middleware, routes, actions, and pages as a consistent auth gate.

## 6) Important Design Choices
- JWT session strategy with short refresh logic over user/org state.
- Email provider only (no password handling in this scaffold).
- Dynamic session extension uses type overrides and comments.

Tradeoffs:
- Simpler auth onboarding.
- Potentially weaker typing around session extension (runtime augmentation).

## 7) Things A Junior Dev Should Notice
- `session.user.activeOrganizationId` is hydrated every token refresh, not just sign-in.
- If `DATABASE_URL` or DB is unavailable, auth callbacks can fail and break session derivation.
- `ts-expect-error` hints this scaffold accepts pragmatic typing gaps.

## 8) Code Review Lens
- correctness risks: stale `activeOrganizationId` if DB writes occur without token refresh.
- edge cases: missing user row after token rotation.
- missing validation: recipient email domain restrictions not shown.
- testability: difficult to unit test callbacks without DB mocking.

## 9) Common Change Scenarios
- Add another auth provider:
  - Extend provider list while preserving JWT callback behavior.
- Add org claim caching:
  - Consider reducing query frequency in `jwt` callback.
- Add richer user claims:
  - Add safe claims only to avoid overfilling JWT size.

## 10) Suggested Exercises
- Trace where `session.user.id` first appears and how it is used in route files.
- Add a console test path that logs JWT callback values in dev.
- Replace email callback provider with OAuth and identify affected session fields.

## 11) Observed Facts vs Inference
Observed facts:
- JWT callback reads DB every call to hydrate active org.
- Email sign-in provider uses custom email sender function.

Inference:
- This design reduces dependence on server-side session store for org context but increases token callback DB calls.
- The active org field is intended as a fast read path for middleware and service resolution.
