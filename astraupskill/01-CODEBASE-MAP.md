# Map credential shape to a usage write

Start with `verifyApiKey(organizationId, keyWithPrefix)` in [apiKeys.ts](../lib/services/apiKeys.ts). Splitting the input produces parts. Length must be two, and neither prefix nor token may be empty. Only then does `hashApiKey` hash the token with SHA-256. The database read combines five requirements: matching prefix, matching hash, matching organization, null revoked timestamp and null deleted timestamp.

A missing match returns null before any write. A matching row leads to an update of `lastUsedAt` by the found id, followed by returning that row. The timestamp update is bookkeeping after the read; it is not an atomic recheck of every lifecycle predicate.

Compare `listApiKeys`, which already filters both lifecycle timestamps. Check the [schema](../lib/db/schema.ts) for `deletedAt`, then [hardDelete.ts](../lib/jobs/hardDelete.ts) for delayed physical deletion. This explains why a retained row cannot be treated as an active credential merely because it still exists.

The [HTTP routes](../app/api/api-keys/route.ts) call create and list with session permissions. No production verifier caller was found. Draw the service's argument boundary rather than inventing a header-extraction path. The [test](../tests/api-key-verify-boundary.test.mjs) invokes that exported verifier directly and records read and write decisions.
