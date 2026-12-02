# Drizzle

Docs: <https://orm.drizzle.team/docs/overview>, <https://orm.drizzle.team/docs/kit-overview>,
<https://orm.drizzle.team/docs/drizzle-config-file>. Facts below checked 2026-12-02.

## Which release line

On 2026-12-02 npm's `latest` tag for `drizzle-orm` and `drizzle-kit` was the 0.x line (0.45 / 0.31) and v1 was a
release candidate on the `rc` tag. Drizzle's website already shows v1 (`drizzle-orm@rc`) in its install steps.

1. Run `pnpm view drizzle-orm dist-tags` and `pnpm view drizzle-kit dist-tags`.
2. Install what `latest` points to. Use `rc`/beta only if the person asks.
3. When reading the docs, check which line a page is for. Differences that matter here (checked 2026-12-02):

| | 0.x (`latest`) | v1 (`rc`) |
|---|---|---|
| Relations | `relations()` per table | `defineRelations()` once, passed as `drizzle({ client, relations })` |
| Migration folder | `drizzle/0000_name.sql` + `meta/_journal.json` | one folder per migration: `drizzle/<timestamp>_<name>/migration.sql` |
| Casing | `casing` option on `drizzle()` | removed; per-table `snakeCase.table(...)` |
| Zod schemas from tables | `drizzle-zod` package | `drizzle-orm/zod` |
| Upgrading existing migrations | n/a | `drizzle-kit up` |

## Install

In `packages/db` (the path from `layout.packages.db`):

```bash
pnpm --filter <scope>/db add drizzle-orm <driver packages>
pnpm --filter <scope>/db add -D drizzle-kit drizzle-seed tsx
```

`drizzle-orm` goes in the pnpm catalog if any other package (for example `packages/auth`) imports it.

## Drivers (checked 2026-12-02)

| Where it runs | Import | Packages | Reference |
|---|---|---|---|
| Docker Postgres, any Postgres from a long-running server | `drizzle-orm/node-postgres` or `drizzle-orm/postgres-js` | `pg` (+ `@types/pg`) or `postgres` | [postgres-docker.md](postgres-docker.md) |
| Neon from serverless functions | `drizzle-orm/neon-http` (one-shot queries) or `drizzle-orm/neon-serverless` (transactions) | `@neondatabase/serverless` | [postgres-neon.md](postgres-neon.md) |
| Supabase | `drizzle-orm/postgres-js` | `postgres` | [postgres-supabase.md](postgres-supabase.md) |
| SQLite file | `drizzle-orm/libsql` | `@libsql/client` | [sqlite.md](sqlite.md) |
| Turso | `drizzle-orm/libsql` (`drizzle-orm/libsql/web` on edge runtimes) | `@libsql/client` | [sqlite.md](sqlite.md) |
| Cloudflare D1 | `drizzle-orm/d1` | none (Worker binding) | [sqlite.md](sqlite.md) |

When local and production need different drivers (Docker locally, Neon in production), pick the driver from the
connection URL or `APP_ENV` in `src/client.ts`, or use a driver that works with both (node-postgres against Neon's
pooled URL works from Node functions). Say which in a comment.

## Package layout

```
packages/db/
  drizzle.config.ts
  drizzle/                 migrations (the `out` folder), committed
  src/
    schema/<kind>.ts       one file per kind of record
    schema/index.ts        re-exports every table (and relations)
    client.ts              creates and exports `db`, server-only
    queries/<kind>.ts      data-access functions, owner id as first argument
    seed.ts
  .env.schema              DATABASE_URL (and others the driver needs)
```

`package.json` `exports`: `"./schema": "./src/schema/index.ts"`, `"./client": "./src/client.ts"`,
`"./queries/*": "./src/queries/*.ts"`. Apps import `<scope>/db/queries/<kind>` from server code only.

## drizzle.config.ts

```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql", // "sqlite" for a file, "turso" for Turso, "sqlite" + driver "d1-http" for D1
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url: /* DATABASE_URL from the env module, see stack-env */ },
});
```

drizzle-kit loads this file itself, so run it through `varlock run --` (see `stack-env`'s `node.md`). Use the
**direct** (unpooled) URL for drizzle-kit when the provider has both.

## Scripts (`packages/db/package.json`)

```json
"db:generate": "varlock run -- drizzle-kit generate",
"db:migrate":  "varlock run -- drizzle-kit migrate",
"db:push":     "varlock run -- drizzle-kit push",
"db:studio":   "varlock run -- drizzle-kit studio",
"db:check":    "varlock run -- drizzle-kit check",
"db:seed":     "varlock run -- tsx src/seed.ts"
```

Root `package.json` gets the same names filtered to the package. Add `db:start`/`db:stop` when Docker is used.

## generate vs push vs migrate

| Workflow | Commands | Use for |
|---|---|---|
| Push | `db:push` | `poc` tier, a throwaway local database, quick prototyping. No history; can drop data after a prompt. |
| Migrations | `db:generate` → review the SQL → commit → `db:migrate` | `product` tier, and any database with data worth keeping |

Rules:

- `product`: never `push` against a shared or production database. Generated SQL is reviewed (renames show up as
  drop + add unless confirmed at the prompt) and committed with the schema change.
- Migrations run before the new code serves traffic: as a deploy step (`stack-deploy`) or a release command, against
  the direct URL. Not on app boot in serverless functions.
- Never edit a migration that has been applied anywhere; add a new one.
- A `poc` that becomes a `product`: run `db:generate` once against the current schema to create the baseline, then
  switch to migrations and record the change in `docs/stack.md`.

## Schema

- One file per kind of record in `src/schema/`; `index.ts` re-exports them.
- Name columns explicitly in snake_case (`text("owner_id")`) so behaviour doesn't depend on casing options, which
  differ between release lines.
- Primary keys: one style per project (UUID with a database default, or text ids generated in code). Say which in
  `docs/data-and-server.md`.
- Every owned table has an owner column (`owner_id` or `organization_id`) with a foreign key to the auth users table
  and an index, because every query filters on it.
- `created_at` with a default of now; `updated_at` set on update (`$onUpdate`).
- Index every column used in a `where` or join of a hot query; unique constraints for natural keys.
- Auth tables are generated by the auth provider's CLI into `src/schema/auth.ts` (`stack-auth`); don't hand-write them.

## Relations

Declare relations for the relational query API (`db.query.<table>.findMany({ with: … })`): `relations()` on 0.x,
`defineRelations()` on v1 (see the table above). Relations are query-time only; foreign keys still go on the columns.

## Client

`src/client.ts` creates the driver client once at module scope and exports `db = drizzle({ client, schema })` (v1:
`{ client, relations }`). Mark it server-only:

- Only `apps/web` imports the package: add the web framework's marker (`import "@tanstack/react-start/server-only"`
  for TanStack Start, `import "server-only"` for Next.js) at the top of `client.ts`.
- A Hono server or scripts import it too: leave the package unmarked and import it only from the web app's
  server-only modules (`*.server.ts` in TanStack Start, files with `import "server-only"` in Next.js).

## Queries

- Functions in `src/queries/<kind>.ts`, owner id first: `list<Kind>s(ownerId, { limit, cursor })`,
  `get<Kind>(ownerId, id)`, `update<Kind>(ownerId, id, input)`.
- Every `where` includes the owner condition; updates and deletes use `returning()` and treat zero rows as not found.
- Unique violations become a conflict `AppError`; other database errors are left to the request logger.

## Seeding

`drizzle-seed` (checked 2026-12-02): `seed(db, schema, { count, seed })` with `.refine((f) => ({ … }))` for realistic
values and related rows; `reset(db, schema)` empties the tables. In `src/seed.ts`:

1. Refuse to run unless `APP_ENV` is a local or test environment.
2. Reset, then seed a fixed number of rows with a fixed seed number so runs are repeatable.
3. Create one known user per owner so local sign-in works (the auth provider decides how).

## Migrating from code

When a host can't run drizzle-kit, `migrate(db, { migrationsFolder })` from `drizzle-orm/<driver>/migrator` applies the
`out` folder. Run it from a script, not from request handlers.

Re-check at run time: release line, driver imports, config keys and the migration folder format.
