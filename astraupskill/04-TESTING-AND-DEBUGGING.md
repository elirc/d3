# Test the production decision, model the database boundary

The [runtime test](../tests/api-key-verify-boundary.test.mjs) loads actual TypeScript service bytes through a local VM loader. It supplies real Node crypto, so the production hash function computes SHA-256. Drizzle expression builders and database methods are explicit adapters. A small predicate evaluator filters fixture rows using the expressions produced by the service; it does not generate or execute SQL.

Four named cases cover a malformed-input matrix, active success, a matrix of deleted/revoked/foreign/hash-or-prefix-mismatched/missing rows, and read/write error propagation. Negative cases assert zero usage writes. Success checks the hash input result, organization predicate, both lifecycle filters, update id and timestamp. Failure checks preserve the original error identity.

Debug from the earliest differing observation. No query for a valid shape suggests a parser issue. A returned deleted row suggests a missing lifecycle predicate. A write for a null match suggests a misplaced guard. A swallowed write error could incorrectly report verification success.

Run `node --experimental-vm-modules --test tests/api-key-verify-boundary.test.mjs` from the project root. The accepted capture is `crud-b04-astra-runtime`. These checks do not mount Next, execute native Drizzle, contact PostgreSQL or simulate a concurrent revoke. Keep any later integration result separate so the evidence remains attributable.
