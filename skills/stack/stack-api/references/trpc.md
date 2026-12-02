# tRPC

For `api: trpc`. Docs: <https://trpc.io/docs>, <https://trpc.io/docs/server/validators>,
<https://trpc.io/docs/server/adapters/fetch>, <https://trpc.io/docs/client/tanstack-react-query/setup>,
<https://trpc.io/docs/client/tanstack-react-query/tanstack-start>, <https://trpc.io/docs/openapi>. Facts below checked
2026-12-02 (v11).

## Packages

| Package | In | For |
|---|---|---|
| `@trpc/server` | `packages/api` | routers, procedures, adapters |
| `@trpc/client` | apps | `createTRPCClient`, links, `routerType` |
| `@trpc/tanstack-react-query` | apps | `createTRPCContext`, `createTRPCOptionsProxy` |

Use the TanStack Query integration `@trpc/tanstack-react-query` (query options), not the older `@trpc/react-query`
hooks. In v11, pass the router type with `routerType<AppRouter>()` instead of a generic argument (the generic form is
deprecated and removed in v12; checked 2026-12-02). Shared `@trpc/*` packages go in the catalog.

## packages/api layout

```
packages/api/src/
  trpc.ts            initTRPC.context<Context>().create(); export router, publicProcedure, protectedProcedure
  context.ts         createContext({ headers }) -> { userId: string | null, ... } from the session (stack-auth)
  routers/<kind>.ts
  root.ts            appRouter; export type AppRouter
```

- `protectedProcedure` is `publicProcedure.use(...)` that throws `UNAUTHORIZED` when `userId` is null and narrows the
  context.
- `.input()` accepts any Standard Schema (Zod, ArkType, Effect via `toStandardSchemaV1`).
- Errors: an `errorFormatter` (or a middleware) maps the project's `AppError` to `TRPCError` codes and puts the
  `AppError` code in `data` so clients recognise it by `code`. Unknown errors reach the client as
  `INTERNAL_SERVER_ERROR` with no details.

## Mounting

| Host | Where | Handler |
|---|---|---|
| TanStack Start | `apps/web/src/routes/api/trpc.$.ts` | `server.handlers` `GET` and `POST` calling `fetchRequestHandler({ endpoint: "/api/trpc", req, router, createContext })` from `@trpc/server/adapters/fetch` |
| Next.js | `app/api/trpc/[trpc]/route.ts` | the same fetch adapter, exported as `GET` and `POST` |
| Hono | `apps/server` | `trpcServer({ router, createContext })` from `@hono/trpc-server` on `app.use("/trpc/*", …)` |

## Clients

- TanStack Start: follow tRPC's TanStack Start guide: `localLink({ router, createContext })` on the server (no HTTP
  round trip during SSR) and `httpBatchStreamLink` in the browser, `createTRPCOptionsProxy` in the router context with
  TanStack Router's SSR query integration.
- Next.js: `createTRPCContext({ router: routerType<AppRouter>() })` gives `TRPCProvider` and `useTRPC`; server
  components prefetch with `createTRPCOptionsProxy` and a caller.
- Native: `createTRPCClient({ router: routerType<AppRouter>(), links: [httpBatchLink({ url, headers })] })` with the
  auth header from `stack-auth`'s Expo setup.
- Server-side calls without HTTP: `t.createCallerFactory(router)`.
- Usage: `trpc.<kind>.get.queryOptions({ id })` with TanStack Query; `stack-data`'s rules apply.

## OpenAPI

Not built into the core. On 2026-12-02 there was an official `@trpc/openapi` in alpha with a recent TypeScript
requirement, and the community `trpc-to-openapi`. If a public OpenAPI API is a real requirement, prefer `orpc` and
say so before choosing tRPC.

Re-check at run time: `routerType` usage, TanStack Start guide, OpenAPI package status.
