# ArkType

For `validation: arktype`. Docs: <https://arktype.io/docs/intro/setup>, <https://arktype.io/docs/primitives>,
<https://arktype.io/docs/objects>, <https://arktype.io/docs/integrations>. Facts below checked 2026-12-02 (ArkType 2;
a 3.0 release candidate was on npm's `next` tag, so check whether `latest` has moved and read its migration notes).

## Install

```bash
pnpm --filter <package> add arktype     # through the catalog
```

ArkType's setup page lists TypeScript settings it needs (for example `strict`); check them against the shared
tsconfig in `packages/config`.

ArkType implements Standard Schema and Standard JSON Schema, so TanStack Form, TanStack Start, oRPC, tRPC, Hono
(`@hono/standard-validator`) and the AI SDK take its types directly.

## Bounds cheat sheet

| Input | Type |
|---|---|
| Name | `"1 <= string <= 100"` (trim with a morph: `type("string.trim").to("1 <= string <= 100")`) |
| Free text | `"string <= 5000"` |
| Email | `"string.email <= 254"` |
| URL | `"string.url"` |
| Id | `"string.uuid"` |
| Count | `"0 <= number.integer <= 1000"` |
| Enum | `"'draft' \| 'published'"` |
| List | `"string[] <= 50"` (length bound on the array), `"0 < string[] <= 50"` when at least one is required |
| Object | `type({ name: "1 <= string <= 100", "note?": "string <= 500" })`; set `"+": "reject"` (or `"delete"`) for unknown keys |

Check keyword names (`string.email`, `string.uuid`, `number.integer`, `string.trim`) in the docs for the installed
major.

## Patterns

- One file per kind: `<kind>.schema.ts` exporting `const <Kind>CreateInput = type({...})` and types with
  `typeof <Kind>CreateInput.infer`.
- Validate: `const out = <Kind>CreateInput(input); if (out instanceof type.errors) …` then map `out` (an `ArkErrors`)
  to the project's validation `AppError`, with per-field messages from each error's path.
- JSON Schema: `schema.toJsonSchema()`.
- Convex: no ArkType bridge; use Convex validators at the boundary and check bounds in the handler
  ([convex.md](convex.md)).

Re-check at run time: major version, keyword names, unknown-key option.
