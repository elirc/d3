# Test the production decision, model the database boundary

## Run it

```bash
node --experimental-vm-modules --test tests/api-key-verify-boundary.test.mjs
```

There is no `test` script in `package.json`; use the command above. No install is needed.

## How the fixture works

[tests/api-key-verify-boundary.test.mjs](../tests/api-key-verify-boundary.test.mjs) (58 lines) loads the actual service bytes through `tests/helpers/load-typescript.mjs`, which strips TypeScript types and evaluates the module in a `vm` context. Every import must be stubbed or the loader throws `Unstubbed external dependency`. The stubs (lines 24-26) are:

- `crypto` - the **real** Node module, so `hashApiKey` computes a genuine SHA-256;
- `drizzle-orm` - `eq`, `isNull`, `and` replaced by tiny builders that return plain objects such as `{op:'eq', a:{column:'keyHash'}, b:'<hex>'}` (line 8);
- `@/lib/db/schema` - `apiKeys` is a `Proxy` that turns any property access into `{column: name}` (line 7);
- `@/lib/db/index` - a fake `db` whose `findFirst` runs the service's `where` object through `matches()` (lines 9-13) against fixture rows, and whose `update` records `{data, where}` (lines 16-23).

So the test sees exactly which predicates the service built, and the fixture evaluator decides which rows those predicates select. It never generates or runs SQL. A predicate that Drizzle would translate differently (for example a case-insensitive comparison) would not be caught here.

## The four cases

| Case | Lines | What it pins |
|---|---|---|
| malformed keys | 29-34 | six shapes (`''`, prefix only, empty token, empty prefix, extra segment, double dot) return `null` with zero queries and zero writes |
| active key | 35-44 | real hash in the `keyHash` predicate, organization predicate, exactly two `isNull` predicates, one update by `id = 'key-1'` with a real `Date` |
| ineligible rows | 45-51 | deleted, revoked, foreign org, wrong hash, wrong prefix, and no rows: one query, zero writes, `null` |
| error identity | 52-58 | a read error and a write error each reject with the same `Error` object; a read error causes no write |

## Debugging order

Start from the earliest observation that differs. No query for a well-formed key: a parser guard is too strict. A returned deleted row: a lifecycle predicate is missing. A write for a `null` match: the `if (!found)` guard moved. A resolved promise when the update threw: someone swallowed the error, which would report a successful verification on a database failure.

## Failure lab: make it red on purpose

Restore after each with `git checkout -- lib/services/apiKeys.ts`. All three were run on 2026-10-06; the counts are what the runner printed.

1. **Drop the deleted-at predicate.** Remove `, isNull(apiKeys.deletedAt)` from line 47. Expect **2 failures**: case 2 (it counts exactly two `isNull` filters) and case 3 (the deleted row now verifies and gets a write).
2. **Drop the part-count guard.** Delete line 42 (`if (parts.length !== 2) return null;`). Expect **1 failure**: case 1, on the `sk_test.test-token.extra` input. The double-dot input still fails safely because its middle segment is empty.
3. **Swallow the usage-write error.** Wrap line 50 in `try { ... } catch {}`. Expect **1 failure**: case 4, on the `writeError` iteration - the promise now resolves with the row instead of rejecting.

Lab 2 is the instructive one: only one of the six malformed inputs actually exercises the new guard. If you delete an input from that list, ask which guard it was the only witness for.

## Limits

These checks do not mount Next, execute Drizzle, contact PostgreSQL, or simulate a concurrent revoke. They test a function no production code calls. Keep any later integration result separate so evidence stays attributable.
