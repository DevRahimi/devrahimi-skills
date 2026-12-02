# Zod

For `validation: zod`. Docs: <https://zod.dev>, <https://zod.dev/api>, <https://zod.dev/v4/versioning>,
<https://zod.dev/json-schema>. Facts below checked 2026-12-02 (Zod 4).

## Install

```bash
pnpm --filter <package> add zod      # with "zod": "catalog:" in each package.json once it's in the catalog
```

- `import * as z from "zod"` is Zod 4. `zod/v4` is a permanent alias; `zod/v3` is the legacy API; `zod/mini` is the
  tree-shakable variant for size-sensitive browser bundles. Use the root import unless bundle size forces `zod/mini`,
  and don't mix the two in one project.
- Every Zod 4 schema implements Standard Schema (`~standard`), so TanStack Form, TanStack Start, oRPC, tRPC and Hono
  take it directly.

## Bounds cheat sheet

| Input | Schema |
|---|---|
| Name | `z.string().trim().min(1).max(100)` |
| Free text | `z.string().trim().max(5000)` |
| Email | `z.email().max(254)` |
| URL | `z.url().max(2048)` |
| Id | `z.uuid()` (or the project's id format) |
| Count | `z.int().min(0).max(1000)` |
| Money in cents | `z.int().min(0).max(<cap>)` |
| Enum | `z.enum(["draft", "published"])` |
| List | `z.array(item).max(50)` (and `.min(1)` when required) |
| Object | `z.strictObject({...})` to reject unknown keys, or `z.object` (strips them) |
| Search params | `z.object({ page: z.coerce.number().int().min(1).max(1000).default(1) })` |

Top-level format functions (`z.email()`, `z.uuid()`, `z.url()`) are the Zod 4 form; the `z.string().email()` methods
are deprecated.

## Patterns

- One file per kind: `<kind>.schema.ts` exporting `<Kind>CreateInput`, `<Kind>UpdateInput` (often
  `CreateInput.partial()`), `<Kind>IdInput`, and types via `z.infer<typeof …>`.
- Parse unknown data with `.safeParse()` and turn failures into the project's validation `AppError`;
  `z.flattenError(error)` (or `z.treeifyError`) gives per-field messages for forms.
- JSON Schema for OpenAPI or AI tools: `z.toJSONSchema(schema)`.
- Drizzle: `drizzle-zod` (0.x) or `drizzle-orm/zod` (v1) generates schemas from tables; add bounds before using them
  for input.
- Convex: `convex-helpers/server/zod4` (`zCustomQuery`, `zCustomMutation`, `zid`) lets Convex functions take Zod
  args; see [convex.md](convex.md).

Re-check at run time: current major, deprecated methods, format helpers.
