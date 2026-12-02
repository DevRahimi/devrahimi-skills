# Postgres on Neon

For `database.production: neon`. Docs: <https://neon.com/docs/connect/connection-pooling>,
<https://neon.com/docs/serverless/serverless-driver>, <https://orm.drizzle.team/docs/connect-neon>,
<https://neon.com/docs/guides/vercel-managed-integration>. Facts below checked 2026-12-02.

## Getting a database

| Way | When | What you get |
|---|---|---|
| Vercel Marketplace (Vercel-managed integration) | Hosting on Vercel | Billing through Vercel, env vars injected per environment, a database branch per preview deployment |
| Neon console or CLI (`neon`, also installed as `neonctl`) | Other hosts, or the person prefers a direct Neon account | Connection strings to copy; branches made by CI or by hand |

Ask the person which. They create the project and paste values (or link it); never create paid resources without
asking. The two Vercel integrations (Vercel-managed and Neon-managed) can't be used in the same Vercel project.

## Pooled vs direct URLs

| URL | Looks like | Use for |
|---|---|---|
| Pooled | hostname has `-pooler` after the endpoint id (PgBouncer, transaction mode) | the app, especially serverless functions |
| Direct | same hostname without `-pooler` | drizzle-kit (`generate`, `migrate`, `push`, `studio`), `pg_dump`, anything using session features |

Session features (`SET`, `LISTEN`, advisory locks, SQL `PREPARE`) don't work through the pooler; protocol-level
prepared statements do. The Vercel-managed integration sets `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED`
(direct), plus `PG*` variables (checked 2026-12-02). Use the same two names elsewhere.

Declare both in `packages/db/.env.schema` (sensitive). `drizzle.config.ts` reads `DATABASE_URL_UNPOOLED`; the client
reads `DATABASE_URL`.

## Driver choice

| Runtime | Driver | Why |
|---|---|---|
| Serverless or edge functions, single queries | `drizzle-orm/neon-http` + `neon()` from `@neondatabase/serverless` | HTTP per query, no connection setup |
| Serverless, needs interactive transactions | `drizzle-orm/neon-serverless` + `Pool` | WebSocket session; Node below 22 needs `ws` (`neonConfig.webSocketConstructor`) |
| Long-running Node server (Hono on Node) | `drizzle-orm/node-postgres` with the pooled URL | ordinary TCP pool |

`@neondatabase/serverless` 1.x only takes tagged templates or `sql.query(text, params)`, not `sql(text, params)`
(checked 2026-12-02). Drizzle hides this; it matters only for raw queries.

## Local and production

Local is Docker Postgres ([postgres-docker.md](postgres-docker.md)) or a Neon dev branch. With Docker locally:

- Neon's HTTP and WebSocket drivers can't talk to a plain Docker Postgres. Either use `node-postgres` everywhere (it
  works against Neon's pooled URL from Node functions), or choose the driver in `client.ts` by environment and test
  both paths.
- Match the Postgres major version of the Neon project.

## Preview branches

A Neon branch is a copy-on-write copy of the parent database, so previews get real schema and data without
touching production.

- **Vercel-managed integration:** creates a branch `preview/<git-branch>` for preview deployments and injects its URLs
  at deploy time (they don't appear in the project's env settings). Branches are deleted with their deployments;
  retention can leave them around after a PR closes (checked 2026-12-02).
- **Other hosts / GitHub Actions:** `neondatabase/create-branch-action` (inputs `project_id`, `api_key`,
  `branch_name`, `parent_branch`; outputs `db_url`, `db_url_pooled`), and the matching delete action on PR close.
  Check the action's README for the current major version.
- Run migrations against the preview branch (direct URL) in the preview build, so schema changes are tested before
  merge. Hand the wiring to `stack-deploy`.

## Rules

- Pooled URL in the app, direct URL for drizzle-kit and migrations.
- Migrations run once per deploy, not per function instance.
- Production branch is protected: no `push` against it.

## Check

- `pnpm db:migrate` against a Neon dev branch succeeds with the direct URL.
- The deployed (or locally run) app reads a row through the pooled URL.
- A preview deployment uses its own branch (check the host's env or Neon's branch list).

Re-check at run time: env var names set by the integration, driver APIs, action versions, CLI package name.
