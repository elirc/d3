# Existence, eligibility and input grammar

## Existence is not eligibility

Soft deletion separates retention from eligibility: a row can stay in the table for audit or delayed cleanup while being ineligible for normal use. `listApiKeys` already encoded that (`isNull(revokedAt)` and `isNull(deletedAt)`, `lib/services/apiKeys.ts:63`). Before the patch the verifier checked only `revokedAt`, so a key hidden from the active list would still have verified. The rule to take away: **every read path that decides "is this usable?" must apply the same lifecycle predicates**, and the easiest way to keep them in step is a shared helper or query fragment rather than two hand-written conjunctions.

Revocation and deletion are separate fields. Keeping both null checks avoids assuming that deletion implies revocation. Organization equality is a third, independent condition: a correct hash belonging to another organization must not verify.

A lifecycle check can also be incomplete *one level up*. The verifier checks the key's own `deletedAt` but not its organization's (`organizations.deletedAt` exists, `lib/db/schema.ts`), and `setActiveOrganizationForUser` shows the codebase does care about that (`lib/services/organizations.ts:15`). Today nothing soft-deletes organizations or keys, so this is latent - but it is exactly the kind of gap the original bug was.

## Input grammar comes first

JavaScript destructuring silently ignores extra array elements: `const [a, b] = "x.y.z".split(".")` gives `a = "x"`, `b = "y"`. Before the patch, `sk_x.token.extra` was looked up as `sk_x` / `token` and could verify. Checking `parts.length !== 2` closes that. The patch does not validate prefix length or token characters; the generation format (`sk_` + 8 hex, then 64 hex) and the acceptance grammar are related but separate contracts, and tightening acceptance could break existing callers.

## Why an unsalted SHA-256 is acceptable here

Contrast this with passwords. A password has low entropy, so a fast unsalted hash can be brute-forced from a leaked hash table; passwords need a slow, salted KDF (scrypt, argon2). An API key here is 256 bits from `crypto.randomBytes(32)` (line 22): no dictionary, no feasible brute force, so a fast hash is the standard choice and lets the database look the key up by hash directly. Two caveats specific to this code: the stored prefix repeats the first 8 hex characters (32 bits) of the secret (line 23), which is harmless at 256 bits but is a habit to avoid - generate the prefix independently; and `listApiKeys` returns the whole row, `keyHash` included, to every role with `view` (exercise 7).

## Hashing is not authorization; a guarded read is not a transaction

The service hashes the secret to find a row, then separately writes `lastUsedAt`. Another request could revoke the key between those steps and the verifier would still return the row. The tests demonstrate the sequential contract; they do not establish SQL isolation. And verification says nothing about `scopes` - the row carries them (`schema.ts:130`), but any future caller must check them itself.
