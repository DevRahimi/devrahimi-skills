# Postgres on Supabase (database only)

For `database.production: supabase`. This file covers the database. Supabase Auth and Supabase Storage are separate
decisions (`decisions.auth`, `decisions.storage`); choosing the database never implies them. If they were chosen,
see `stack-auth` and `stack-storage`.

Docs: <https://supabase.com/docs/guides/database/connecting-to-postgres>,
<https://supabase.com/docs/guides/database/drizzle>, <https://orm.drizzle.team/docs/connect-supabase>,
<https://supabase.com/docs/guides/local-development/cli/getting-started>. Facts below checked 2026-12-02.

## Connection strings

| Connection | Host and port | Prepared statements | Use for |
|---|---|---|---|
| Direct | `db.<ref>.supabase.co:5432`, user `postgres` | yes | migrations, `pg_dump`, long-running servers. IPv6 unless the IPv4 add-on is bought |
| Session pooler (Supavisor) | `<region>.pooler.supabase.com:5432`, user `postgres.<ref>` | yes | migrations or servers on IPv4-only networks |
| Transaction pooler (Supavisor) | same host, port `6543` | **no** | serverless and edge functions |

Copy the exact strings from the project's **Connect** dialog; host formats change. Use two variables in
`packages/db/.env.schema`, both sensitive: `DATABASE_URL` (transaction pooler for serverless, direct or session for a
long-running server) and `DATABASE_URL_UNPOOLED` (direct, or session pooler when IPv6 isn't available) for drizzle-kit.

## Driver

`drizzle-orm/postgres-js` with `postgres`. With the transaction pooler, turn prepared statements off:

```ts
const client = postgres(ENV.DATABASE_URL, { prepare: false });
```

## Local development

| Option | When |
|---|---|
| Docker Postgres ([postgres-docker.md](postgres-docker.md)) | Only the database is from Supabase. Lightest. Match the Postgres major version. |
| Supabase CLI local stack | Supabase Auth or Storage are also used, or the project relies on Supabase-specific schemas or extensions |

Supabase CLI (checked 2026-12-02, CLI v3):

```bash
pnpm --filter <scope>/db add -D supabase
pnpm --filter <scope>/db exec supabase init     # creates supabase/ with its config
pnpm --filter <scope>/db exec supabase start    # needs Docker; prints local URLs and keys
pnpm --filter <scope>/db exec supabase stop
```

The local database URL is `postgresql://postgres:postgres@localhost:54322/postgres`. CLI v3 works locally by default
and uses `--remote` for the hosted project; commands that change a hosted project ask for confirmation. Check the
changelog if the installed CLI is a different major.

## Migrations

Pick one owner for schema changes and say which in `docs/stack.md`:

- **Drizzle owns the schema** (default with `orm: drizzle`): drizzle-kit migrations against the direct URL. Don't also
  write Supabase CLI migrations for the same tables.
- Supabase CLI migrations only when the project's schema is managed in SQL there (for example heavy use of RLS
  policies written by hand). Then Drizzle reads the schema with `drizzle-kit pull` and doesn't generate migrations.

Row-level security: if all data access goes through Drizzle on the server with a privileged role, RLS doesn't protect
anything by itself; the owner filter in every query does. RLS matters when browsers or apps query Supabase directly
(see `stack-auth`'s `supabase-auth.md`). Still enable RLS on public-schema tables so the auto-generated Data API
doesn't expose them.

## Preview branches

Supabase has branching tied to Git (paid plans; check the current docs and price). If not used, previews share a
staging project. Ask; hand host wiring to `stack-deploy`. On Vercel, Supabase is also available through the Vercel
Marketplace.

## Rules

- `prepare: false` whenever the transaction pooler is used.
- drizzle-kit uses the direct or session URL, never the transaction pooler.
- No Supabase client (`@supabase/supabase-js`) is added for database access when Drizzle is the ORM.

## Check

- `pnpm db:migrate` succeeds against the hosted project using the unpooled URL.
- The app reads a row through `DATABASE_URL` from a deployed or local function.

Re-check at run time: connection host formats, CLI major and flags, branching availability.
