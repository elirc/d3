# Map credential shape to a usage write

## The verifier, line by line

`verifyApiKey(organizationId, keyWithPrefix)` is at [lib/services/apiKeys.ts:40-52](../lib/services/apiKeys.ts):

| Line | Step | Outcome on failure |
|---|---|---|
| 41-42 | `split(".")`; require exactly two parts | `null`, no hash, no query |
| 43-44 | destructure; require both non-empty | `null`, no hash, no query |
| 45 | `hashApiKey(token)` - SHA-256 hex of the token part only (helper at 12-14) | - |
| 46-48 | `findFirst` where prefix, hash and organization match **and** `revokedAt` and `deletedAt` are null | - |
| 49 | no match | `null`, no write |
| 50 | update `lastUsedAt` by `found.id` | error propagates |
| 51 | return the row | - |

The usage write is bookkeeping after the read, not an atomic re-check: nothing stops a revoke landing between lines 46 and 50.

## How a key is made

`createApiKey` (lines 16-38) generates 32 random bytes as 64 hex chars (`raw`), takes `sk_` plus the **first 8 characters of `raw`** as the prefix (line 23), stores `keyHash = sha256(raw)`, and returns `"<prefix>.<raw>"` once (line 37). So a presented key's token part is the whole `raw`, and its prefix repeats the start of it. That is why verification hashes only the part after the dot.

## The rest of the API-key surface

| Entry | File | Auth | Plan gate |
|---|---|---|---|
| `GET /api/api-keys` | `app/api/api-keys/route.ts:8-16` | session + `view` on `apiKey` | none |
| `POST /api/api-keys` | `app/api/api-keys/route.ts:18-29` | session + `manage_api_keys` | **none** |
| `POST /api/api-keys/revoke` | `app/api/api-keys/revoke/route.ts:7-17` | session + `manage_api_keys` | none |
| `createApiKeyAction` | `actions/api-key-actions.ts:8-15` | `withPermission("manage_api_keys")` | `checkFeature(..., "apiKeys")` (line 10) |
| `revokeApiKeyAction`, `listApiKeysAction` | `actions/api-key-actions.ts:17-26` | `withPermission` | none |

Two facts from this table drive exercises in chapter 05: the plan gate exists on the server action but not on the HTTP route that does the same thing, and every role down to `viewer` has `view` on `apiKey` (`lib/rbac/permissions.ts:51`, `71`, `86`, `95`), so they all receive whatever `listApiKeys` returns.

## Lifecycle columns

The `api_keys` table (`lib/db/schema.ts:123-135`) has `revokedAt` and `deletedAt`. `revokeApiKey` (lines 54-59) sets `revokedAt`, scoped by id **and** organization. Nothing in the codebase sets `api_keys.deletedAt` - the only `deletedAt: new Date()` write is for memberships (`lib/services/members.ts:90`). The cleanup job `lib/jobs/hardDelete.ts:14-16` physically deletes keys 30 days after `deletedAt`; revoked-but-not-deleted keys are kept forever.

## The test

[tests/api-key-verify-boundary.test.mjs](../tests/api-key-verify-boundary.test.mjs) loads the real service through `tests/helpers/load-typescript.mjs` and calls `verifyApiKey` directly. Draw the boundary at the service's arguments: there is no header-parsing route to test.
