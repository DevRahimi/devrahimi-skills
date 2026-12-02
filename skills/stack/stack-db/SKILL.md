---
name: stack-db
description: Sets up the database and ORM decided in docs/stack.md - Convex in packages/backend, or Postgres (Docker locally; Neon or Supabase in production) or SQLite (file, Turso, Cloudflare D1) with Drizzle in packages/db - including local setup, connection strings, schema layout, migrations, seeding and preview branches. Use when adding a database, choosing or wiring a Postgres or SQLite provider, setting up Drizzle or Convex, writing a schema, running migrations or push, seeding, adding preview database branches, or fixing connection and pooling problems.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Database and ORM

Sets up where data lives and how server code reaches it: the engine (Convex, Postgres, SQLite), the local and
production providers, and Drizzle when the engine is SQL. Auth tables come from `stack-auth`, input validation from
`stack-validation`, query and cache rules from `stack-data`, env wiring from `stack-env`, and host settings from
`stack-deploy`.

| Reference | Use when |
|---|---|
| [convex.md](references/convex.md) | `database.engine: convex` |
| [drizzle.md](references/drizzle.md) | `orm: drizzle` (any SQL engine) |
| [postgres-docker.md](references/postgres-docker.md) | `database.local: docker` |
| [postgres-neon.md](references/postgres-neon.md) | `database.production: neon` |
| [postgres-supabase.md](references/postgres-supabase.md) | `database.production: supabase` |
| [sqlite.md](references/sqlite.md) | `database.engine: sqlite` (`file`, `turso`, `d1`) |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.database`, `decisions.orm`, `decisions.backend`,
   `decisions.auth`, `decisions.hosting`, `project.tier`, `layout` (`packages.db`, `packages.backend`, `scope`).
2. `database` or `orm` missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its
   comparison method). A key that is `not-needed` → confirm with the person before adding it.
3. Check the current official docs for each chosen option before writing code (Context7, or the URLs at the top of
   each reference). Versions, CLI flags and driver APIs change; the references record what was true on the date
   they give.
4. Existing project: find what is already there (schema files, `drizzle.config.*`, `convex/`, compose files,
   connection code). Don't migrate anything the person hasn't asked to change.

## Steps

1. **Pick the references.** One engine reference (Convex, or Drizzle plus the local and production providers).
   Convex needs no ORM: `orm` is `none`.
2. **Create the package** at the path in `layout`: `packages/backend` for Convex, `packages/db` for Drizzle. Name it
   `<scope>/backend` or `<scope>/db`, `exports` pointing at source (no build step).
3. **Local database first.** Docker Postgres, a SQLite file, a local D1, or a Convex dev deployment, following the
   engine's reference. Add `db:*` scripts to the package and filtered ones at the root
   (`"db:migrate": "pnpm --filter <scope>/db db:migrate"`).
4. **Env.** Declare every connection variable in the reading package's `.env.schema` (sensitive), read it through
   the generated env module, and run CLIs through Varlock, as `stack-env` describes. Apps that run the package
   import its schema.
5. **Schema and client.** Write the first table for the project's main kind of record, the db client, and the
   migration setup from [drizzle.md](references/drizzle.md) or [convex.md](references/convex.md).
6. **Production provider.** Wire Neon, Supabase, Turso or D1 from its reference: connection strings, pooled vs
   direct, how migrations run against it. Ask the person to create the project or database and paste values; never
   invent credentials.
7. **Previews.** When the provider supports branches (Neon, Supabase, Convex preview deployments), note how preview
   deployments get their own database and hand the host part to `stack-deploy`.
8. **Seed.** A small, repeatable seed for local development (`db:seed`), never run against production.
9. **Write down the data rules** for the project in `docs/data-and-server.md` (owned by `stack-data`): where
   data-access modules live and the rules below, with the project's real paths.

## Rules

- **Data access lives in server-only modules.** The db client and query functions sit in `packages/db` (or Convex
  functions). Framework server functions and routes call them; they stay thin.
- **Never import the db client into client code.** Mark the client module server-only the way the framework
  supports (TanStack Start's `*.server.ts` naming or `@tanstack/react-start/server-only` import, Next.js
  `import "server-only"`), so a mistaken import fails the build.
- **Scope every query to its owner.** Rows that belong to a user or organisation carry an owner column, and every
  read, update and delete filters on it, using the id from the session (never one sent by the browser). Missing and
  not-yours look the same to the caller: not found.
- **Bound every list.** Queries that return many rows take a limit (and a cursor for paging); no unbounded reads in
  request paths.
- **Schema changes go through the chosen workflow.** `push` only on a `poc` or a throwaway local database;
  migrations (generated, reviewed, committed) for a `product`. Never edit an applied migration.
- **One connection per process.** Create the client once at module scope; on serverless use the provider's driver
  or pooled URL as the reference says.
- **Secrets stay server-side.** Connection strings and tokens are sensitive items in `.env.schema`, never public.
- **Errors** from data access become the project's `AppError` (see `stack-logging`) at the server boundary: not found,
  conflict (unique violation) and validation failures get their own `code`; anything else stays internal.

## Check

| Command | Passing looks like |
|---|---|
| `pnpm db:start` (Docker) or the engine's local command | database reachable |
| `pnpm db:generate` then `pnpm db:migrate` (Drizzle product) or `pnpm db:push` (poc) | migration created and applied, no prompts left |
| `pnpm --filter <scope>/backend exec convex dev --once` (Convex) | functions pushed, `_generated` up to date |
| `pnpm db:seed` | runs twice in a row without errors |
| `pnpm check-types` | passes |
| search `apps/*/src` client code for imports of the db client | none outside server-only modules |
| `pnpm build` and each app's `dev` | build passes; a page that reads the first table loads |

Fix failures before reporting done.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.database` (`engine`, `local`, `production`) and `decisions.orm`, plus `layout.packages.db` or
  `layout.packages.backend`.
- Section `## Database: <engine> (<production> in production, <local> locally)`: why, what else was considered,
  cost with the date checked (look prices up again if they're used to argue a change), migration workflow (push or
  migrations), when to revisit.
- A dated line under `## Changes`, e.g. `- 2026-12-02: database set up by stack-db (postgres + drizzle, neon,
  docker locally).`
