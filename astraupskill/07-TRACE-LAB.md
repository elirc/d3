# Separate parse, eligibility and bookkeeping

Use the following worksheet with `sk_test.test-token` and a fixture row whose prefix, SHA-256 hash and organization match. Record the service's returned value and each database call rather than reasoning only from the final test status.

| Scenario | Parse | Read outcome | Usage write | Service outcome |
|---|---|---|---|---|
| Extra segment | Reject | No read | None | null |
| Empty token | Reject | No read | None | null |
| Active matching row | Accept | Row | One timestamp update | Same row |
| Soft-deleted row | Accept | No eligible row | None | null |
| Revoked or foreign row | Accept | No eligible row | None | null |
| Read failure | Accept | Throws | None | Original error |
| Usage failure | Accept | Row | Attempt throws | Original error |

Now annotate each read predicate with the invariant it enforces. Prefix and hash identify the credential, organization constrains its context, and lifecycle timestamps constrain eligibility. No single condition replaces the others.

Add an eighth row for concurrent revocation after the read. Leave its durable outcome unresolved because the harness does not run two database transactions. This deliberate gap is part of the lesson: a useful trace marks the boundary of its evidence rather than guessing a guarantee from sequential control flow.
