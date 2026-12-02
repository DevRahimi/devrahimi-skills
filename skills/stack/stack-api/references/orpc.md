# oRPC

For `api: orpc`. Typed procedures with any Standard Schema validator, OpenAPI generation built in. Docs (v1):
<https://v1.orpc.dev/docs/getting-started>, <https://v1.orpc.dev/docs/procedure>,
<https://v1.orpc.dev/docs/adapters/tanstack-start>, <https://v1.orpc.dev/docs/adapters/next>,
<https://v1.orpc.dev/docs/adapters/hono>, <https://v1.orpc.dev/docs/integrations/tanstack-query>,
<https://v1.orpc.dev/docs/openapi/openapi-specification>. Facts below checked 2026-12-02.

## Version

On 2026-12-02 npm `latest` was v1 (1.17.x) and v2 was in beta; <https://orpc.dev> already documents v2. Install
`latest` and read the docs for that major (v1 at `v1.orpc.dev`). If `latest` has moved to v2, follow the v1 → v2
migration page: OpenAPI metadata, generator options, converter imports and `RPCLink` options changed.

## Packages

| Package | In | For |
|---|---|---|
| `@orpc/server` | `packages/api` | procedures, routers, handlers, `createRouterClient` |
| `@orpc/client` | apps | `createORPCClient`, `RPCLink` (`@orpc/client/fetch`) |
| `@orpc/tanstack-query` | apps | `createTanstackQueryUtils` |
| `@orpc/openapi` (+ the validation library's converter, e.g. `@orpc/zod`) | `packages/api` | only for a public OpenAPI API |
| `@orpc/contract` | `packages/api` | only for contract-first (contract shared without the implementation) |

Shared `@orpc/*` packages go in the catalog so every package uses one version.

## packages/api layout

```
packages/api/src/
  context.ts         Context type: { userId: string | null, headers, ... } built per request by the host
  procedures.ts      `pub` = os.$context<Context>(); `authed` = pub.use(auth middleware that requires userId)
  routers/<kind>.ts  procedures for one kind of record
  router.ts          appRouter = { <kind>: <kind>Router, ... }; export type AppRouter
  index.ts           exports router, AppRouter, createContext
```

- Procedures: `authed.input(<Kind>Input).handler(({ input, context }) => <dataAccess>(context.userId, input))`.
  `.input()` and `.output()` accept any Standard Schema.
- Context is built by the host from the request: the session from `stack-auth` gives `userId`. Never accept a user
  id in input.
- Errors: throw `ORPCError` with the `AppError`'s code and message, or convert `AppError` to `ORPCError` in one
  middleware so procedures throw `AppError` like everything else. Unknown errors become a generic internal error.
- With evlog, use its oRPC integration (`evlog/orpc`) per `stack-logging`.

## Mounting

| Host | Where | Handler |
|---|---|---|
| TanStack Start | `apps/web/src/routes/api/rpc.$.ts` | `createFileRoute("/api/rpc/$")({ server: { handlers: { ANY } } })` calling `RPCHandler` (`@orpc/server/fetch`) `handle(request, { prefix: "/api/rpc", context })` |
| Next.js | `app/rpc/[[...rest]]/route.ts` | same handler exported as each HTTP method |
| Hono | `apps/server` | `app.use("/rpc/*", …)` calling `handler.handle(c.req.raw, { prefix: "/rpc", context })`; no body-reading middleware before it |

`handle` returns `{ matched, response }`; fall through (404) when not matched.

## Clients

- Web: `createORPCClient<RouterClient<AppRouter>>(new RPCLink({ url }))`. In TanStack Start, make it isomorphic
  (`createIsomorphicFn`): on the server use `createRouterClient(router, { context })` so SSR doesn't make an HTTP
  call to itself; in the browser use `RPCLink`. Next.js: see the "optimize SSR" best-practice page.
- Native (Expo): `RPCLink` with the API's absolute URL and the auth header or cookie from `stack-auth`'s Expo setup.
- TanStack Query: `orpc = createTanstackQueryUtils(client)`; then `orpc.<kind>.get.queryOptions({ input })` and
  `.mutationOptions()`. Query keys come from oRPC; the rest of `stack-data`'s rules still apply.

## OpenAPI (public API)

- Serve with `OpenAPIHandler` (`@orpc/openapi/fetch`) on a separate prefix (e.g. `/api/v1`), only for procedures meant
  to be public (`.route({ method, path })` on each).
- Generate the spec with `OpenAPIGenerator` and the converter for the project's validation library (v1: Zod 4 →
  `ZodToJsonSchemaConverter` from `@orpc/zod/zod4`). Check oRPC's docs for the ArkType or Effect Schema converter.
- Public routes authenticate with API keys or bearer tokens, not cookies; rate-limit them.

Re-check at run time: major version, handler and link options, converter imports.
