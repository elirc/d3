# API-key lifecycle as a CRUD invariant

D3 is a multi-tenant SaaS starter (Next.js 14, Auth.js v5, Drizzle/PostgreSQL, Stripe, Resend). This course studies one service, [lib/services/apiKeys.ts](../lib/services/apiKeys.ts) (66 lines): `createApiKey` stores a SHA-256 hash and returns the raw credential once; `listApiKeys` excludes revoked and soft-deleted rows; `revokeApiKey` sets `revokedAt`; and `verifyApiKey` looks a presented key up. The verifier had two inconsistencies: it ignored extra dot-separated segments, and it did not exclude soft-deleted keys.

The patch requires exactly two non-empty segments and adds `isNull(apiKeys.deletedAt)` alongside the existing prefix, hash, organization and revocation predicates. The original is preserved in [snapshots/apiKeys.ts.original.txt](snapshots/apiKeys.ts.original.txt).

**Scope, honestly stated.** Nothing in this checkout calls `verifyApiKey` (`grep -rn verifyApiKey --include=*.ts .` finds only its definition), and no code path ever sets `api_keys.deleted_at` - so the deleted-at filter is a defensive alignment with `listApiKeys`, not a fix to a reachable exploit. The HTTP create/list/revoke routes use session authentication. This is a tested service improvement and a learning vehicle; chapter 05 then takes you to real, reachable defects elsewhere in the API-key and invitation code.

## Run the test

```bash
node --experimental-vm-modules --test tests/api-key-verify-boundary.test.mjs
```

No install needed; Node >= 22.13 (the loader uses `stripTypeScriptTypes`). Expect `# tests 4 / # pass 4`. Re-run on 2026-10-06 with Node 22.16.0 in a fresh clone without `node_modules`: 4/4 passed. The four cases execute the real service with real Node SHA-256 and explicit Drizzle/database adapters.

## Chapters

| Chapter | Purpose | Budget |
|---|---|---|
| [01 map](01-CODEBASE-MAP.md) | The verifier line by line, and the rest of the API-key surface | 20 min |
| [02 concepts](02-CONCEPTS.md) | Existence vs eligibility, input grammar, why SHA-256 is fine here | 30 min |
| [03 worked change](03-WORKED-CHANGE.md) | The two-hunk diff | 15 min |
| [04 testing](04-TESTING-AND-DEBUGGING.md) | The predicate-evaluator fixture, plus a failure lab with verified counts | 40 min |
| [05 practice](05-PRACTICE.md) | Ten exercises; 6-10 are reviews of live defects | 2-3 h |
| [06 solutions](06-SOLUTIONS-AND-REVIEW.md) | Answers, including a runnable test that proves an invitation bug | 30 min |
| [07 trace lab](07-TRACE-LAB.md) | Parse, eligibility and bookkeeping worksheet | 20 min |
| [VERIFICATION](VERIFICATION.md) | What ran, when, and its limits | 10 min |
