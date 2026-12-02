---
name: stack-validation
description: Sets up the one validation library decided in docs/stack.md - Zod (default), ArkType or Effect Schema - and the rules for using it, including bounds on every server input, where shared schemas live, Standard Schema interop with TanStack Form, TanStack Start, oRPC, tRPC, Hono and the AI SDK, and Convex validators at Convex function boundaries. Use when adding input validation, writing schemas for forms, server functions, API routes or env, choosing between Zod, ArkType and Effect Schema, finding two validation libraries in one project, or validating Convex function arguments.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Validation

One validation library per project, used for every input that crosses a trust boundary: server functions, API
routes and procedures, webhooks, forms, search params, AI structured output. Forms wiring comes from `stack-data`,
server entry points from `stack-api`, Convex function structure from `stack-db`, env from `stack-env` (Varlock has its
own schema format, not this library).

| Reference | Use when |
|---|---|
| [zod.md](references/zod.md) | `validation: zod` |
| [arktype.md](references/arktype.md) | `validation: arktype` |
| [effect-schema.md](references/effect-schema.md) | `validation: effect-schema` |
| [convex.md](references/convex.md) | `database.engine: convex` (any library) |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.validation`, `decisions.effect`,
   `decisions.database`, `decisions.backend`, `decisions.api`, `decisions.forms`, `decisions.ai`, `layout`.
2. `validation` missing or listed in `deferred` → decide it first with the `stack-advisor` skill. The default is
   `zod`; `arktype` for hot validation paths or a strong preference; `effect-schema` when `effect` is adopted.
3. Check the current docs for the chosen library (Context7, or the URLs in its reference). Effect 4 and Zod 4 both
   renamed APIs within the last year.
4. Existing project: search for every validation import (`zod`, `arktype`, `effect`'s `Schema`, `valibot`, `yup`,
   `joi`, `@sinclair/typebox`). More than one → point it out and ask which stays; don't migrate without a yes.

## Choosing (when the person asks)

| | Zod | ArkType | Effect Schema |
|---|---|---|---|
| Fits | Default; widest ecosystem | Fast validation, concise type-like syntax | Projects already using Effect |
| Standard Schema | built in | built in (and Standard JSON Schema) | via `Schema.toStandardSchemaV1(schema)` |
| JSON Schema | `z.toJSONSchema()` | `.toJsonSchema()` | `Schema.toJsonSchemaDocument()` |
| Watch out for | bundle size in the browser (`zod/mini` exists) | smaller ecosystem; v3 was a release candidate on 2026-12-02 | conversion step for every non-Effect consumer |

## Who accepts what (checked 2026-12-02)

| Consumer | Takes |
|---|---|
| TanStack Form validators | any Standard Schema |
| TanStack Router `validateSearch` | any Standard Schema |
| TanStack Start `createServerFn().validator()` | any Standard Schema (or a function) |
| oRPC `.input()`/`.output()`, tRPC `.input()` | any Standard Schema |
| Hono | `sValidator` from `@hono/standard-validator` (any), `zValidator` (Zod) |
| AI SDK structured output and tools | Zod directly, or a Standard **JSON** Schema (ArkType as is; Effect via `Schema.toStandardJSONSchemaV1`), or `jsonSchema()` |
| Convex function `args` | Convex validators only (see [convex.md](references/convex.md)) |
| Better Auth | uses Zod internally as its own dependency; the app doesn't need Zod for it |

No adapter packages are needed where "any Standard Schema" is listed. Re-check a consumer's docs before relying on a
row; this support is spreading quickly.

## Steps

1. Install the library where schemas live and in apps that import it, through the pnpm catalog
   (`"zod": "catalog:"`), following the library's reference.
2. Decide where shared schemas live (below) and create the first one for the main kind of record: create input,
   update input, id input.
3. Use it at every boundary the project has: server functions or procedures, route handlers, webhooks, forms, search
   params.
4. Add the library's conventions to `docs/data-and-server.md` (owned by `stack-data`): file naming, bounds, how
   errors reach forms.

## Where schemas live

- **One app, one server:** next to the feature, in a module with no server imports
  (`apps/web/src/<area>/<kind>.schema.ts`), so the form and the server function import the same schema.
- **Shared by several apps (web + native) or with an RPC layer:** in the package both already depend on:
  `packages/api` with `orpc`/`trpc`, `packages/backend` on Convex. If there is no such package, propose a
  `packages/schemas` (`<scope>/schemas`) and add it to `layout` once the person agrees.
- Schema modules import only the validation library and other schema modules: never the db client, server
  helpers or React.
- Database-derived schemas (Drizzle's schema generators) are a starting point; add bounds before using them for input.

## Rules

- **Exactly one validation library.** No second one for a single feature; Convex's `v` validators are the only
  addition, at Convex function boundaries.
- **Every server input is validated with bounds**:
  - strings: max length always (names ~100, titles ~200, free text a few thousand; pick and note limits per field),
    min length where empty is invalid, trimmed;
  - numbers: integer or not, min and max;
  - lists: max items (and min where needed);
  - ids: the id format (uuid, cuid) rather than any string;
  - enums as literal unions; unknown object keys stripped or rejected, never passed to the database;
  - email, URL and dates with the library's format checks.
- **Validate at the boundary, trust inside.** Server code after the validator uses the parsed value, never the raw
  input.
- **Client validation is for UX**; the server validates again with the same schema.
- **Types come from schemas** (`z.infer`, `typeof t.infer`, `Schema.Type`), not written twice.
- **Validation failures** become the project's `AppError` with a validation code and per-field messages, which forms
  show next to the field.
- **Parse outside data too:** webhook payloads, third-party API responses and AI output are validated before use.

## Check

| Check | Passing looks like |
|---|---|
| Search imports for other validation libraries | only the chosen one (plus Convex `v` on Convex) |
| `pnpm check-types` | passes; no hand-written types duplicating a schema |
| Call a server function with an over-long string, a negative count and an oversized list | each rejected with a validation error naming the field |
| Submit a form with the same input | field errors shown inline |

Fix failures before reporting done.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.validation`; add `layout.packages.schemas` if that package was created.
- Defaults section (Zod) or a `## Validation: <library>` section for ArkType or Effect Schema: why, when to revisit.
- A dated line under `## Changes`, e.g. `- 2026-12-02: validation set up by stack-validation (zod).`
