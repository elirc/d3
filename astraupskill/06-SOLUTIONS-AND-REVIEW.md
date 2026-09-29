# Answers and acceptance criteria

Extra segments fail the part-count guard. Empty prefix or token fails the existing nonempty guard. None reaches the hash or database. A well-formed deleted or revoked key is hashed and queried, but its lifecycle predicate prevents a match and no usage update occurs. A foreign organization's row fails organization equality even if its hash is correct.

A lookup error propagates before usage update. A usage-write error propagates after a match and attempted update. Neither is converted into a null result or a successful verification. Null represents no eligible match or invalid input, whereas an exception preserves an operational failure for the caller to handle.

In the race exercise, read eligibility can become stale before the separate update. The current code and harness do not atomically bind acceptance to the latest revocation state. A conditional write or transaction design needs a clear acceptance contract and database-level evidence; merely adding the word transaction to a comment is insufficient.

Award two points each for parser boundaries, lifecycle distinction, organization scope, error identity and concurrency limits. During review, require the exact original snapshot, actual-source execution and negative write assertions. Reject a claim of exposed endpoint repair: the inspected routes use session-based create/list actions, and no production caller of the verifier was found. This does not invalidate the service correction, but it limits its operational claim.
