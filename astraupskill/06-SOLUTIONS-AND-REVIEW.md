# Answers and acceptance criteria

## 1-4. The verifier ledger

Extra segments fail the part-count guard (line 42); an empty prefix or token fails the non-empty guard (line 44). None reaches the hash or the database. A well-formed deleted or revoked key is hashed and queried, but a lifecycle predicate excludes it, so no usage write occurs; the row's continued existence is irrelevant because eligibility is decided by the predicates, not by presence. A foreign organization's row fails `eq(apiKeys.organizationId, organizationId)` even with a correct hash.

A lookup error propagates before any write. A usage-write error propagates after a match and an attempted update. Neither becomes `null` or a success. `null` means "no eligible match or invalid input"; an exception means "operational failure" - callers must be able to tell them apart, which is why case 4 compares error identity rather than just "it threw".

## 5. Add a witness

`prefix + '.a.b'` (or any three non-empty segments). The double-dot input in the shipped list does not count: its empty middle segment is also caught by line 44.

## 6. An invitation that half-accepts - runnable proof

Save as `tests/invitation-accept.test.mjs` and run `node --experimental-vm-modules --test tests/invitation-accept.test.mjs`. It passes against the current code (verified 2026-10-06), which is the point: it pins the bug.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadTypeScript } from './helpers/load-typescript.mjs';
const root = fileURLToPath(new URL('..', import.meta.url));

test('acceptInvitation reaches an undefined users table', async () => {
  const writes = [];
  const col = new Proxy({}, { get: (_t, n) => ({ column: n }) });
  const db = {
    query: {
      organizationInvitations: { findFirst: async () => ({ id: 'inv-1', organizationId: 'org-a', role: 'member', expiresAt: null }) },
      organizationMemberships: { findFirst: async () => undefined }
    },
    insert: () => ({ values: async () => { writes.push('insert-membership'); } }),
    update: () => ({ set: (d) => ({ where: async () => { writes.push('update:' + Object.keys(d).join(',')); } }) })
  };
  const mod = await loadTypeScript('lib/services/invitations.ts', { root,
    globals: { TextEncoder, process: { env: {} } },
    stubs: {
      crypto: { randomUUID: crypto.randomUUID },
      jose: { SignJWT: class {}, jwtVerify: async () => ({ payload: { orgId: 'org-a', email: 'a@x.test', role: 'member', jti: 'j1' } }) },
      'drizzle-orm': { and: (...a) => a, eq: (a, b) => [a, b], isNull: (a) => a },
      '@/lib/db/index': { db },
      '@/lib/db/schema': { organizationInvitations: col, organizationMemberships: col, organizations: col },
      '@/lib/rbac/permissions': { canPerformAction: async () => true, PermissionAction: undefined, PermissionResource: undefined },
      '@/lib/services/resend': { sendInviteEmail: async () => {} },
      '@/lib/services/audit': { audit: async () => { writes.push('audit'); } }
    } });
  await assert.rejects(mod.acceptInvitation('tok', 'user-1', 'a@x.test'),
    (e) => e.name === 'ReferenceError' && /users is not defined/.test(e.message));
  assert.deepEqual(writes, ['insert-membership', 'update:status,acceptedAt']);
});
```

Three loader details you will hit when testing other services: the module reads `process.env` and `TextEncoder` at import time (`invitations.ts:10`), so both must be passed as `globals`; and `PermissionAction`/`PermissionResource` are type-only names imported in a value import (line 6), which type stripping keeps, so the stub must export them (any value). The fix is one import (`users` from `@/lib/db/schema`), plus wrapping the three writes in a transaction so a failure cannot leave a consumed invite. After the fix, this test should be rewritten to assert the full write sequence including `activeOrganizationId` and `audit`.

## 7. Who can read key hashes?

Every role with `view` on `apiKey` - all four - receives full rows. The hash of a 256-bit random key is not practically reversible, so the immediate risk is low; the principle violated is least privilege, and the prefix field also leaks 8 hex characters of each secret. Fix: `columns: { id, name, keyPrefix, scopes, createdAt, lastUsedAt }` in `listApiKeys`, and an independently random prefix in `createApiKey`.

## 8. Plan gate side door

Only the server action calls `checkFeature`. Moving the check into `createApiKey` (or a shared `assertFeature` called by both entry points) closes the side door and prevents the next entry point from forgetting it. Note that `POST /api/api-keys` also uses `apiKeyCreateSchema.parse` (throws, so a bad payload is a 500 rather than a 400) - a second inconsistency with the route-level validation style used elsewhere.

## 9. Redirect loop

Signed-in, no org: `GET /dashboard` -> 307 `/onboarding` -> middleware again, `/onboarding` is protected, no org -> 307 `/onboarding` -> ... until the browser gives up. Fix: skip the active-org check when `pathname.startsWith("/onboarding")`. The Edge-runtime question is a genuine unknown from reading alone; say so, and verify with `npm run build` / a dev request before claiming either way.

## 10. Webhook that forgets

Sequence: event `evt_1` arrives -> row inserted as `received` -> subscription upsert throws -> route returns 400 "Invalid signature" -> Stripe retries `evt_1` -> `findFirst` finds the row -> `{ idempotent: true }` -> 200, and the subscription update is never applied. Fixes: treat only `status = 'processed'` as a duplicate (or insert-and-process in one transaction), and distinguish signature failures (400) from processing failures (500, so Stripe retries meaningfully).

## Rubric (10 points)

2 - parser boundaries and the one-witness insight; 2 - lifecycle vs existence, including the org-level gap; 2 - error identity; 2 - at least two of exercises 6-10 with file:line evidence; 2 - honest limits (no caller of `verifyApiKey`, no SQL executed, Edge question left open). Reject any claim that an exposed authentication endpoint was repaired.
