# Convex

For `database.engine: convex` (`local: convex-dev`, `production: convex-cloud`). Convex is database and backend in one:
`orm` is `none`, and `backend` includes `convex`. Docs: <https://docs.convex.dev/database/schemas>,
<https://docs.convex.dev/functions/validation>, <https://docs.convex.dev/cli>,
<https://docs.convex.dev/components/using>, <https://docs.convex.dev/production/environment-variables>. Convex also
publishes AI guidelines (<https://docs.convex.dev/ai>); read them before writing functions. Facts below checked
2026-12-02.

## Package

Convex lives in `packages/backend` (from `layout.packages.backend`), named `<scope>/backend`:

```
packages/backend/
  convex/
    schema.ts
    convex.config.ts       only when components or typed env are used
    <kind>.ts              queries and mutations for one kind of record
    http.ts                only for HTTP actions (stack-api)
    _generated/            written by the CLI, committed
  .env.schema              documents CONVEX_DEPLOYMENT and the deployment URL (stack-env)
  package.json
```

```bash
pnpm --filter <scope>/backend add convex
```

Add `convex` to the pnpm catalog: apps that use the client (`convex/react`) install it too.

Scripts in `packages/backend/package.json` (run the CLI installed in the package with `pnpm exec`, not `pnpm dlx`, so
the CLI and library versions match):

```json
"dev":     "convex dev",
"setup":   "convex dev --until-success",
"codegen": "convex codegen"
```

- First run (`pnpm --filter <scope>/backend setup`) asks the person to log in and pick or create a project, then
  writes `CONVEX_DEPLOYMENT` and the deployment URL to `packages/backend/.env.local`. The person runs it; it's
  interactive.
- The root `dev` task runs the package's `dev` alongside the apps (Turborepo `persistent: true`).
- Expose generated code to apps through `exports`, for example `"./api": "./convex/_generated/api.js"` and
  `"./dataModel": "./convex/_generated/dataModel.d.ts"` (check the generated file names). Apps import
  `<scope>/backend/api`.
- Apps read the deployment URL from their own env module as a public item. `convex deploy` can inject it into the
  app build (`--cmd-url-env-var-name <NAME>`); use the same name the app's schema declares. Deploy wiring belongs to
  `stack-deploy` (preview and production deploy keys).

## Schema

`convex/schema.ts` with `defineSchema` and `defineTable` from `convex/server`, `v` from `convex/values`:

- One table per kind of record; fields typed with `v.*`.
- Owned records have `ownerId` (the auth user's id, or an `organizationId`) and an index starting with it:
  `.index("by_owner", ["ownerId"])`. Compound indexes put the owner first: `["ownerId", "status"]`.
- Query through indexes: `ctx.db.query("<kind>s").withIndex("by_owner", (q) => q.eq("ownerId", userId))`. Don't use
  `.filter()` on tables that grow; add an index.
- Lists use `.take(n)` or `.paginate(opts)` (with `paginationOptsValidator`); never `.collect()` on an unbounded set.

## Functions

- `query`, `mutation`, `action` from `./_generated/server` for functions the client may call; `internalQuery`,
  `internalMutation`, `internalAction` for everything else (scheduled jobs, HTTP actions, other functions).
- Every public function declares `args` with validators (and `returns`). Convex validators have no length or range
  bounds: check bounds in the handler or as `stack-validation` describes for Convex.
- Identity comes from `ctx.auth.getUserIdentity()` (null when signed out). Write one helper per project that returns
  the user id or throws, and call it first in every public function on owned data. Never take a user id from `args`.
- Read the record, compare its owner to the caller, and treat "not yours" as not found.
- User-facing failures throw `ConvexError` (from `convex/values`) with data shaped like the project's `AppError`
  (`code`, `message`, `status`; see `stack-logging`). Clients recognise them by `code`.
- Actions call third-party APIs; they reach the database only through `ctx.runQuery`/`ctx.runMutation` on internal
  functions.

## Components

Installable backend modules (rate limiting, Resend, Better Auth, aggregates, workpools). Install the package, then
register it in `convex/convex.config.ts`:

```ts
import { defineApp } from "convex/server";
import example from "@convex-dev/<component>/convex.config";

const app = defineApp();
app.use(example);
export default app;
```

Reach it through `components.<name>` from `./_generated/api`. Check each component's README for its import path and
peer versions.

## Environment variables

Convex functions read env set on the deployment (`pnpm --filter <scope>/backend exec convex env set NAME value`, with
`--prod` for production), not Varlock. Since convex 1.39, variables can be declared in `defineApp({ env: { … } })` and
read as typed `env` from `./_generated/server` (checked 2026-12-02); prefer that over `process.env` when the installed
version supports it. List each variable in `packages/backend/.env.schema` for documentation, and tell `stack-deploy`
which deployments need it.

## Seeding

An `internalMutation` in `convex/seed.ts` that refuses to run when the deployment is production, run with
`pnpm --filter <scope>/backend exec convex run seed:run` (or `convex dev --run seed:run` on first boot).

## Previews

Preview deploy keys create a separate Convex deployment per preview build. Hand the setup to `stack-deploy`.

## Check

- `pnpm --filter <scope>/backend exec convex dev --once` pushes without type or schema errors.
- `pnpm --filter <scope>/backend exec convex codegen` leaves `git status` clean (generated files are current).
- An app page reads data through the generated `api` and updates when a row changes.

Re-check at run time: CLI flags, typed env support, component import paths.
