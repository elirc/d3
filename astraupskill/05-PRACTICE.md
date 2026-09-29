# Predict the read and write ledger

For each input, write three answers before running the suite: is the token hashed, is the database queried, and is usage updated? Use a valid active row in the requested organization as the starting fixture.

1. Add a third segment to the key. Then try an empty prefix and an empty token. Identify the first guard that stops each input.
2. Keep the key well-formed but set `deletedAt`. Repeat with only `revokedAt` set. Explain why physical retention does not imply eligibility.
3. Move the row to another organization while keeping its prefix and hash unchanged. Name the predicate responsible for rejection.
4. Make the lookup throw a sentinel error. Then make the usage update throw instead. Predict which calls are recorded and whether null is returned.
5. Draw a race where the read succeeds and a concurrent revoke occurs before usage update. State exactly which claim the focused suite cannot establish.

For a review exercise, compare the generated-key format with the accepted-key grammar. Propose a stricter format rule only after considering compatibility for existing callers. Grade your answers on exact call order, zero-write assertions and separation of tested behavior from design proposals. Do not invent HTTP status codes for a service with no wired verifier route in this checkout.
