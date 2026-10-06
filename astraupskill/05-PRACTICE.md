# Practice

Exercises 1-5 are about the verifier and are checked with the test command from [04](04-TESTING-AND-DEBUGGING.md). Exercises 6-10 review live code paths that no test covers; their checks are things you can confirm by reading, `grep`, or (exercise 6) a runnable proof whose working version is in [06](06-SOLUTIONS-AND-REVIEW.md).

## Level 1 - predict the ledger

**1. Which guard stops it?**
- Goal: For `sk_test.test-token.extra`, `.test-token`, `sk_test.` and `sk_test..test-token`, predict: hashed? queried? written? and which line returns `null`.
- Check: case 1 (`tests/api-key-verify-boundary.test.mjs:29-34`) asserts zero queries and zero writes for all of them. For the line, use failure lab 2: only the `.extra` input changes outcome when line 42 is removed.

**2. Retention is not eligibility.**
- Goal: Predict the outcome for a well-formed key whose row has `deletedAt` set, then one with only `revokedAt` set.
- Check: both are in case 3 (lines 45-51): one query, zero writes, `null`. Explain in one sentence why the row still being in the table does not matter.

**3. Organization scope.**
- Goal: Move the row to `org-b` with the same prefix and hash and verify for `org-a`.
- Check: case 3's `{organizationId:'org-b'}` patch. Name the predicate responsible (`eq(apiKeys.organizationId, organizationId)`, `apiKeys.ts:47`).

**4. Errors keep their identity.**
- Goal: Predict the recorded calls when the lookup throws, then when the usage update throws.
- Check: case 4 - zero updates for `readError`, one for `writeError`; both reject with the identical `Error` object. Then do failure lab 3 and watch the `writeError` iteration fail.

## Level 2 - extend the test

**5. Add a witness.**
- Goal: Add a seventh malformed input that, like `.extra`, is caught *only* by the part-count guard (`apiKeys.ts:42`) and not by the non-empty guard.
- Hint: any key with three or more non-empty segments works.
- Check: with the guard present, `# pass 4`. With line 42 deleted, case 1 still fails - and now fails for *your* input too (comment out `.extra` to confirm).

## Level 3 - review the code around it

**6. An invitation that half-accepts.**
- Goal: Read `acceptInvitation` (`lib/services/invitations.ts:92-141`) and its imports (lines 1-8). What happens on the "new member" path?
- Check: `grep -n "users" lib/services/invitations.ts` shows `users` used at lines 117 and 128, while `grep -n "^import" lib/services/invitations.ts` shows it is never imported. On the new-member path the membership insert (121-126) and the "accepted" update (127) run, then line 128 throws `ReferenceError: users is not defined` - so the member is added, the invite is consumed, the active organization is never set, and no audit row is written. The working proof test in 06 passes against the code as it is.

**7. Who can read key hashes?**
- Goal: Follow `GET /api/api-keys` from permission check to response.
- Check: the route requires only `view` on `apiKey` (`app/api/api-keys/route.ts:13`), which `owner`, `admin`, `member` and `viewer` all have (`lib/rbac/permissions.ts:51, 71, 86, 95`); it returns `listApiKeys(organizationId)` (line 15), a `findMany` with no `columns` selection (`apiKeys.ts:61-66`). Conclude that every viewer receives `keyHash`, `keyPrefix` and `scopes` for every key. Propose an explicit column list.

**8. A plan gate with a side door.**
- Goal: Compare the two ways to create a key.
- Check: `grep -rn "checkFeature" --include=*.ts .` finds the definition (`lib/billing/planGate.ts:8`) and exactly one call, in `actions/api-key-actions.ts:10`. `POST /api/api-keys` (`app/api/api-keys/route.ts:18-29`) creates keys with no plan check. State the impact (a free-plan org can create keys over HTTP) and where the check belongs (in `createApiKey` itself, so no caller can skip it).

**9. A middleware redirect loop.**
- Goal: Trace a signed-in user with no organization visiting `/dashboard`.
- Check: `middleware.ts:7-19` lists `/onboarding` as protected; lines 46-47 redirect any protected path to `/onboarding` when there is no active org - including `/onboarding` itself. Write the request sequence and propose the fix (exempt `/onboarding` from the active-org check). Note what you could not verify without running the app: whether Next 14 can run this middleware at all, since it imports a Drizzle/`pg` service (`middleware.ts:4`) and Next 14 middleware runs on the Edge runtime.

**10. A webhook that forgets.**
- Goal: Read `handleStripeWebhookEvent` (`lib/services/billing.ts:91-...`) with the route `app/api/billing/webhook/route.ts`.
- Check: the event row is inserted with status `received` (lines 97-102) *before* the subscription is processed; a retry with the same `event.id` returns `{ idempotent: true }` at line 95 without checking that status. The route's single `catch` (webhook route lines 18-20) reports every failure, including a processing failure, as `400 Invalid signature`. Your review comment should explain how one transient database error permanently drops a subscription update.
