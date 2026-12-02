# Effect Schema

For `validation: effect-schema`, normally together with `effect` adopted (`stack-effect`). Docs (v4):
<https://effect.website/docs/v4/schema/filters>,
<https://effect.website/docs/v4/schema/standard-schema>; migration notes
<https://github.com/Effect-TS/effect/blob/main/migration/v3-to-v4.md>. Facts below checked 2026-12-02.

## Version

Effect 4 is stable (4.0 released 2026-10-01); Schema is part of the `effect` package: `import { Schema } from
"effect"`. The separate `@effect/schema` package is deprecated. Most examples online are Effect 3 and use old names:

| Effect 3 | Effect 4 |
|---|---|
| `Schema.maxLength(n)` / `Schema.maxItems(n)` | `Schema.isMaxLength(n)` (strings and arrays) |
| `Schema.between(a, b)` | `Schema.isBetween({ minimum, maximum })` |
| `Schema.standardSchemaV1(s)` | `Schema.toStandardSchemaV1(s)` |
| `Schema.decodeUnknown` | `Schema.decodeUnknownEffect` |

Checks are applied with `.check(...)`, not `.pipe(filter)`.

## Install

`effect` in the catalog; installed where schemas live and in apps that import them.

## Bounds cheat sheet (v4)

| Input | Schema |
|---|---|
| Name | `Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(100))` (`Schema.Trim` trims on decode; `isTrimmed()` only checks) |
| Free text | `Schema.String.check(Schema.isMaxLength(5000))` |
| Email | `Schema.String.check(Schema.isMaxLength(254), Schema.isPattern(<email regex>))` (no built-in email schema found on 2026-12-02) |
| Count | `Schema.Finite.check(Schema.isInt(), Schema.isBetween({ minimum: 0, maximum: 1000 }))` |
| Enum | `Schema.Literals(["draft", "published"])` |
| List | `Schema.Array(item).check(Schema.isMaxLength(50))` |
| Object | `Schema.Struct({ ... })` (unknown keys are dropped on decode by default; check the parse options) |

## Using it outside Effect code

Effect schemas don't expose `~standard` themselves. Convert once per schema at the boundary:

- TanStack Form, TanStack Start `.validator()`, oRPC, tRPC, Hono `sValidator`: `Schema.toStandardSchemaV1(schema)`.
  The schema must not need services to decode.
- AI SDK and OpenAPI: `Schema.toStandardJSONSchemaV1(schema)` or `Schema.toJsonSchemaDocument(schema)`.

Keep the converted values next to the schema (`export const <Kind>CreateInputStd = Schema.toStandardSchemaV1(…)`) so
every consumer uses the same one.

## Patterns

- One file per kind: `<kind>.schema.ts` with `Schema.Struct` definitions and types via `typeof X.Type`.
- Inside Effect code: `Schema.decodeUnknownEffect(schema)(input)` and handle the parse error in the Effect error
  channel; outside: `Schema.decodeUnknownSync` or the Standard Schema conversion.
- Errors: map parse errors to the project's validation `AppError` with per-field messages at the boundary
  (`stack-effect` shows where).
- Convex: Convex validators at the boundary ([convex.md](convex.md)); decode with Effect Schema in the handler if more
  checks are needed.

Re-check at run time: Schema API names (v4 is still settling), `Literals` and email helpers, Standard Schema
conversion.
