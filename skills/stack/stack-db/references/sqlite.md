# SQLite: file, Turso, Cloudflare D1

For `database.engine: sqlite`. Always with Drizzle ([drizzle.md](drizzle.md)). Docs:
<https://orm.drizzle.team/docs/get-started-sqlite>, <https://orm.drizzle.team/docs/connect-turso>,
<https://docs.turso.tech/sdk/ts/orm/drizzle>, <https://orm.drizzle.team/docs/connect-cloudflare-d1>,
<https://developers.cloudflare.com/d1/>. Facts below checked 2026-12-02.

| `local` / `production` | Fits | Watch out for |
|---|---|---|
| `file` / `turso` | Small apps and proofs of concept on any host; the same driver locally and in production | One writer at a time; Turso's product and package names have been changing |
| `file` / `d1` | The app is hosted on Cloudflare Workers | Only reachable through a Worker binding; local runs through Wrangler |
| `file` only | A `poc` that never leaves one machine or one long-running server | Serverless hosts have no persistent disk |

## SQLite file (local) with libSQL

```bash
pnpm --filter <scope>/db add drizzle-orm @libsql/client
```

- `DATABASE_URL=file:local.db` in `packages/db/.env.local` (relative to the process's working directory; prefer an
  absolute or package-relative path built in `client.ts` so every app hits the same file).
- Client: `drizzle({ client: createClient({ url, authToken }) })` from `drizzle-orm/libsql`.
- `drizzle.config.ts`: `dialect: "sqlite"` for a plain file, `"turso"` when production is Turso (it accepts `file:`
  URLs too).
- Add `*.db`, `*.db-journal`, `*.db-wal`, `*.db-shm` to `.gitignore`.

## Turso (production)

- The person creates the database (Turso CLI `turso`, installed by Turso's own instructions, or the dashboard):
  `turso db create <name>`, `turso db show <name> --url`, `turso db tokens create <name>` (checked 2026-12-02).
- Variables in `packages/db/.env.schema`: `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (sensitive). Locally the URL is
  the `file:` URL and the token is empty. (Using `DATABASE_URL`/`DATABASE_AUTH_TOKEN` instead is fine; pick one pair.)
- `drizzle.config.ts`: `dialect: "turso"`, `dbCredentials: { url, authToken }`.
- On edge runtimes use `drizzle-orm/libsql/web` with `@libsql/client/web`.
- Turso also publishes newer `@tursodatabase/*` packages. On 2026-12-02 Turso's own Drizzle page still used
  `@libsql/client`; check which one Drizzle's Turso page uses before installing.
- Previews: a database per preview (see `turso db create --help` for creating one from an existing database or
  file) or one shared staging database. Ask.

## Cloudflare D1 (production)

Only fits when the app runs on Cloudflare (`hosting.web: cloudflare`).

1. Create: `pnpm dlx wrangler d1 create <name>` (or with `wrangler` as a dev dependency of the app,
   `pnpm exec wrangler …`). Add the binding to the app's `wrangler.jsonc`:

   ```jsonc
   "d1_databases": [{
     "binding": "DB",
     "database_name": "<name>",
     "database_id": "<id>",
     "migrations_dir": "../../packages/db/drizzle"
   }]
   ```

   Drizzle v1's folder-per-migration layout also needs `"migrations_pattern"` (for example
   `"<migrations_dir>/*/migration.sql"`; added mid-2026, check the D1 migrations page).
2. Client: `drizzle(env.DB, { schema })` from `drizzle-orm/d1`, created per request from the Worker's bindings. In
   TanStack Start on Cloudflare, read bindings the way Cloudflare's framework guide says (for example
   `import { env } from "cloudflare:workers"`). Export a `createDb(binding)` function from `packages/db` instead of
   a module-level `db`.
3. Migrations: `drizzle-kit generate` writes SQL into `packages/db/drizzle`; apply with
   `wrangler d1 migrations apply <name> --local` for local dev and `--remote` for production (Wrangler tracks what
   ran). Drizzle's `d1-http` driver in `drizzle.config.ts` (`accountId`, `databaseId`, `token`) is the alternative
   for `drizzle-kit migrate`/`push`/`studio` against the remote database; use one way to apply migrations, not both.
4. Local: `wrangler dev` (or the Cloudflare Vite plugin) runs a local D1; data lives under `.wrangler/` (ignored).
5. Seeding: a SQL file applied with `wrangler d1 execute <name> --local --file …`, or a Worker route only enabled
   locally.

## Rules

- Write concurrency is limited: keep transactions short and avoid long-running writes in request paths.
- Turn on foreign keys if the driver doesn't by default (`PRAGMA foreign_keys = ON` on plain SQLite files; check).
- One way to apply migrations per environment.

## Check

- `pnpm db:migrate` (or `wrangler d1 migrations apply --local`) creates the tables.
- The app reads and writes a row locally; for D1, also through `wrangler dev`.

Re-check at run time: Turso package names, Wrangler commands and D1 config keys, Drizzle's D1 and Turso pages.
