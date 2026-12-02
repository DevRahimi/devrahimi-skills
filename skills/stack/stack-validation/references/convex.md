# Convex validators

For any project with `database.engine: convex`, whatever `validation` is. Docs:
<https://docs.convex.dev/functions/validation>, convex-helpers <https://github.com/get-convex/convex-helpers>. Facts
below checked 2026-12-02.

## At the Convex boundary

Convex function `args` (and `returns`) take Convex validators (`v` from `convex/values`), not Standard Schema.
Every public `query`, `mutation` and `action` declares them. Builders: `v.string()`, `v.number()`, `v.int64()`,
`v.boolean()`, `v.id("<table>")`, `v.array()`, `v.object()`, `v.record()`, `v.union()`, `v.literal()`,
`v.optional()`, `v.nullable()`, `v.null()`.

Convex validators have **no length or range bounds** (only platform limits such as 1 MB strings and 8192 array
items). So bounds need one of:

| Way | When |
|---|---|
| Parse the args again in the handler with the project's library (a schema with bounds) before using them | ArkType, Effect Schema, or a few functions |
| `convex-helpers` Zod wrappers: `zCustomQuery` / `zCustomMutation` from `convex-helpers/server/zod4`, `zid("<table>")` for ids | `validation: zod`; schemas with bounds become the args directly |
| A small shared helper per project that validates and throws the validation `ConvexError` | any library; keeps handlers short |

Whichever way, the rule from `SKILL.md` holds: every string, number and list argument is bounded.

## Shared schemas on Convex

- Schemas used by both the app (forms) and Convex functions live in `packages/backend` (for example
  `packages/backend/shared/<kind>.schema.ts`, outside `convex/` if they import nothing Convex-specific) and are
  exported to apps.
- Use `v.id("<table>")` (or `zid`) for ids so Convex checks the table.
- `convex-helpers/standardSchema` converts the other way (a Convex validator to Standard Schema) when a form wants to
  reuse the exact `args` shape; bounds still come from the project's library.

## Errors

Validation failures inside handlers throw `ConvexError` with data shaped like the project's `AppError` (validation
code, per-field messages). Failures of the `args` validator itself are thrown by Convex before the handler runs;
clients show them as a generic invalid-input error.

Re-check at run time: convex-helpers paths (`/server/zod4` vs `/server/zod3`), new validator builders.
