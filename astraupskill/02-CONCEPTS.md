# Existence, eligibility and input grammar

Soft deletion separates retention from eligibility. A row may remain available for cleanup or audit while being ineligible for normal reads. Here, listing already encodes that distinction. Verification must apply the same lifecycle rule or a key hidden from the active list can still be accepted by the verifier.

Revocation and deletion are distinct fields. Keeping both null checks avoids assuming that every deletion also sets the revocation timestamp. Organization matching is another independent condition: a valid hash in another organization must not satisfy the requested organization's lookup.

Input grammar comes first. JavaScript destructuring silently ignores unused array elements, so taking the first two results of `split('.')` accepts a trailing segment. Checking the total part count closes that gap. This patch does not validate a particular prefix length or restrict token characters; generation rules and acceptance grammar are related but not identical contracts.

Finally, hashing is not authorization and a guarded read is not a transaction. The service hashes the secret to look up a row, then separately writes usage. Another operation could revoke or delete the row between those steps. The tests demonstrate the sequential contract with explicit predicates; they do not establish SQL isolation or correctness of every future caller's permission checks.
