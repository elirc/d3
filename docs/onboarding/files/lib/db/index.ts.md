## 1) What This File Is For
This file creates and exports the Drizzle database client.

It is an infrastructure entry point for DB access in services and route handlers.

## 2) Why This File Matters
All persistence in the codebase goes through this shared `db` object, so this file is effectively the persistence boundary.

It also documents required runtime prerequisites (`DATABASE_URL`).

## 3) Key Exports / Main Units
- `db`: configured Drizzle instance with schema bindings.
- `connectionString` check and `client` construction.

## 4) How It Works
It:
1. reads `process.env.DATABASE_URL`,
2. throws an explicit error if missing,
3. creates `postgres` client with SSL enabled in production,
4. exports `drizzle(client, { schema })`.

No query helpers live here; it is intentionally thin.

## 5) How It Connects To Other Files
- Imported by most services in `lib/services/*` and auth config.
- Works with `lib/db/schema.ts` to provide typed table definitions.
- Shared by scripts and jobs through service calls that import `db`.

## 6) Important Design Choices
- Fail-fast initialization by throwing if URL missing.
- Single global connection object reused by import graph.

Tradeoff:
- Simple and predictable.
- Global clients can make test setup noisier unless mocked.

## 7) Things A Junior Dev Should Notice
- Environment configuration is strict; no default DB fallback.
- SSL toggle depends on `NODE_ENV`.
- The file exports only `db`, so query helpers should stay local to services.

## 8) Code Review Lens
- correctness risks: SSL mode mismatch in staging/production can break connectivity.
- edge cases: connection lifecycle management in serverless environments.
- maintainability: central client means all queries must pass lint/runtime expectations.
- testability: difficult to swap in-memory DB unless using env separation.

## 9) Common Change Scenarios
- Add connection pool tuning:
  - Tune postgres-js options while keeping exports stable.
- Add query logging instrumentation:
  - Wrap client creation to surface slow queries in dev.
- Add read replica support:
  - Requires routing-aware client boundaries and larger architectural changes.

## 10) Suggested Exercises
- Trace where `db` is imported and group call sites by read/write patterns.
- Add a local dev guard that ensures DATABASE_URL format looks like Postgres URL.
- Evaluate whether existing jobs and API calls can share the same client settings safely.

## 11) Observed Facts vs Inference
Observed facts:
- Missing `DATABASE_URL` crashes startup.
- SSL flag is toggled by environment.

Inference:
- The project expects deployment with a production-ready Postgres endpoint and likely does not run without persistent DB connectivity.
