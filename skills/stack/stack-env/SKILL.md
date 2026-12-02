---
name: stack-env
description: Sets up environment variables with Varlock in a pnpm/Turborepo monorepo - one .env.schema per app or package that reads env, typed env modules from codegen, secrets marked sensitive, browser exposure for TanStack Start/Vite, Next.js and Expo, and the hand-off of values to the host. Use when scaffolding a project, adding or renaming an env var or secret, wiring env into a new app or package, fixing code that reads process.env directly, or when env values are missing, untyped or leaking to the browser.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Env with Varlock

Declares every environment variable in a `.env.schema` next to the code that reads it, generates a typed env module
per app/package, and wires Varlock into each app so values are validated at build and boot and secrets never reach the
browser. Setting values on the host (Vercel, Cloudflare, Netlify, EAS) belongs to `stack-deploy`; which variables a
provider needs comes from that provider's layer skill (`stack-db`, `stack-auth`, …), which adds them through the rules
here.

| Reference | Use |
|---|---|
| [schema.md](references/schema.md) | Schema layout, decorators, monorepo imports, codegen, files to commit |
| [vite.md](references/vite.md) | TanStack Start (and any Vite app), including the Cloudflare target |
| [nextjs.md](references/nextjs.md) | Next.js |
| [expo.md](references/expo.md) | Expo app |
| [node.md](references/node.md) | Hono server, CLI tools in packages (drizzle-kit, auth CLIs), scripts, Convex |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.env`, `layout`, `decisions.web`,
   `decisions.native`, `decisions.backend`, `decisions.hosting`.
2. `env` missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison method).
   `env: not-needed` → confirm with the person before adding anything.
3. Check the current Varlock docs before writing code: <https://varlock.dev/guides/monorepos/>,
   <https://varlock.dev/reference/root-decorators/>, <https://varlock.dev/reference/item-decorators/>, and the
   integration page for each app. Varlock ships its own agent skill in the package
   (`node_modules/varlock/skills/varlock/SKILL.md`); read it once `varlock` is installed. Decorators change.
4. Existing project: list every env read (`process.env`, `import.meta.env`, `Deno.env`) and every `.env*` file.
   `pnpm exec varlock init --agent` can draft a schema from `.env.example` and code. Confirm each change with the person.

## Steps

1. **Root schema for the environment flag.** Create `/.env.schema` holding only `APP_ENV` and
   `@currentEnv=$APP_ENV` ([schema.md](references/schema.md#root-schema)). Every other schema imports `APP_ENV`
   from it first.
2. **One `.env.schema` per app or package that reads env.** Packages that read none get none. Each declares only the
   variables its own code reads, with the shared header from [schema.md](references/schema.md#package-schema):
   required and sensitive by default, typed env module at `./src/env.ts` with `exposeEnv=local`.
3. **Apps import the schemas of packages they run.** Package code runs inside the app's process, so the app loads
   those variables too: `# @import(../../packages/db/)` in `apps/web/.env.schema`. Imports flow one way (apps →
   packages → root), never in a cycle.
4. **Install** `varlock` in every app/package with a schema, through the pnpm catalog (`"varlock": "catalog:"`),
   plus the integration package for each app type (table below).
5. **Wire each app** following its reference:

   | App | Integration | Reference |
   |---|---|---|
   | TanStack Start / Vite | `@varlock/vite-integration` (`@varlock/cloudflare-integration` on Workers) | [vite.md](references/vite.md) |
   | Next.js | `@varlock/nextjs-integration` | [nextjs.md](references/nextjs.md) |
   | Expo | `@varlock/expo-integration` | [expo.md](references/expo.md) |
   | Hono / Node, package CLIs | `varlock/auto-load` or `varlock run --` | [node.md](references/node.md) |
   | Convex functions | none: Convex's typed `env` | [node.md](references/node.md#convex) |

6. **Codegen.** Add `"env:generate": "varlock codegen"` to each app/package with a schema and
   `"env:generate": "turbo run env:generate"` at the root (task with `"cache": false` in `turbo.json`). Run it and
   commit the generated `src/env.ts` files (see [schema.md](references/schema.md#codegen) for why).
7. **Local values** go in `.env.local` (or `.env.<env>.local`) next to the schema that declares them; one place per
   value, picked up by the apps through their imports. Ask the person for real secrets; never invent them.
8. **Turborepo env.** List `APP_ENV` in `globalEnv`, and in each app's `build` task `env` list the variables the host
   injects at build time, so strict env mode passes them through and they change the cache key
   ([schema.md](references/schema.md#turborepo)).
9. **`.gitignore`**: `.env`, `.env.local`, `.env.*.local`. Commit `.env.schema` and `.env.<env>` files that hold no
   secrets.
10. **Hand off to `stack-deploy`** the list of variables per app and environment, which are sensitive, and whether the
    build needs `_VARLOCK_ENV_KEY` (see each integration reference).

## Rules

- Never read `process.env` or `import.meta.env` directly. Import `ENV` from the package's generated `./env` module.
  Exceptions: config files that tools load before Varlock (note why in a comment), and Convex functions, which use
  Convex's typed `env` ([node.md](references/node.md#convex)).
- Every variable is declared in the schema of the package whose code reads it, with a `@type`, a one-line comment
  saying what it is, and an `@example` when the format isn't obvious.
- Secrets stay sensitive (the default). Mark an item `@public` only if it is safe in a browser bundle or app binary.
- Browser-visible values are chosen by `@public`, not by name prefix. Keep framework prefixes off new names.
- Never put real values in `.env.schema`. Defaults there are only for safe, non-secret local values.
- After changing a schema: run `pnpm env:generate`, update `turbo.json` env lists if the host injects it, and tell
  `stack-deploy` the host needs the value.
- One environment flag (`APP_ENV`) for the whole repo. Don't use `NODE_ENV` as the flag (Varlock's docs advise
  against it).

## Check

| Command | Passing looks like |
|---|---|
| `pnpm exec varlock load` in each directory with a schema | every item valid, sensitive values redacted |
| `pnpm env:generate` then `git status` | no changes to generated files (they're current) |
| `pnpm check-types` | passes with the generated env modules |
| search for `process.env` / `import.meta.env` outside generated files and allowed config | no hits |
| `pnpm build`, then `pnpm exec varlock scan` | build passes; no sensitive value found in plaintext |
| each app's `dev` | starts and prints Varlock's load output with no errors |

Fix failures before reporting done.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.env: varlock`.
- Section `## Env`: where schemas live, the environment flag, and how each host gets its values (filled in by
  `stack-deploy`).
- A dated line under `## Changes`, e.g. `- 2026-12-02: env set up by stack-env (varlock, schemas in apps/web,
  packages/db).`
