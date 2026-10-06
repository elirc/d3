# Make two missing conditions explicit

See the whole change for yourself (two hunks, three added lines and one changed line):

```bash
diff astraupskill/snapshots/apiKeys.ts.original.txt lib/services/apiKeys.ts
```

Before the patch, the verifier used (snapshot line 41):

```ts
const [prefix, token] = keyWithPrefix.split(".");
```

The replacement (`lib/services/apiKeys.ts:41-44`) preserves both values while rejecting surplus segments:

```ts
const parts = keyWithPrefix.split(".");
if (parts.length !== 2) return null;
const [prefix, token] = parts;
if (!prefix || !token) return null;
```

The lookup (line 47) also gains `isNull(apiKeys.deletedAt)` in the existing conjunction. Prefix, hash, organization and revoked-at conditions remain. Compare the [snapshot](snapshots/apiKeys.ts.original.txt) with the [service](../lib/services/apiKeys.ts) rather than evaluating the parser change in isolation.

For `sk_test.test-token.extra`, execution now stops before hashing and database access. For `sk_test.test-token`, it hashes the token and evaluates all five conditions. A soft-deleted matching row yields no eligible result, so no usage write occurs. An active matching row keeps the existing return and timestamp behavior.

Neither create nor revoke is rewritten. Revoke was already organization-scoped. The patch also leaves read/write concurrency unchanged: it is a sequential eligibility correction, not a guarantee that revocation cannot race verification. The tests make those observable differences explicit without substituting a copied verifier implementation.
