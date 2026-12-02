# Framework routes (built-in backend)

For `backend` containing `framework-routes`. Docs: TanStack Start
<https://tanstack.com/start/latest/docs/framework/react/guide/server-functions>,
<https://tanstack.com/start/latest/docs/framework/react/guide/middleware>,
<https://tanstack.com/start/latest/docs/framework/react/guide/server-routes>,
<https://tanstack.com/start/latest/docs/framework/react/guide/import-protection>; Next.js
<https://nextjs.org/docs/app/api-reference/file-conventions/route>, <https://nextjs.org/docs/app/guides/data-security>,
<https://nextjs.org/docs/app/api-reference/file-conventions/proxy>. Facts below checked 2026-12-02.

## TanStack Start

TanStack Start v1 is stable. The server-function validator method was renamed back to **`.validator()`** before
stable; `.inputValidator()` is deprecated and removed in recent releases (checked 2026-12-02). Many examples online
still show the old name or `createServerFileRoute`; follow the current docs.

### Files

| File | Holds | Imported from |
|---|---|---|
| `src/<area>/<kind>.functions.ts` | `createServerFn` wrappers | anywhere (loaders, components) |
| `src/<area>/<kind>.server.ts` | server-only helpers that aren't in `packages/db` | server code only |
| `src/server/middleware.ts` | auth and other function middleware | `.functions.ts` files |
| `src/routes/api/**` | server routes (HTTP endpoints, webhooks, handlers for auth or RPC) | the router |
| `src/start.ts` | global request and function middleware (only when needed) | Start |

Import protection is on by default: the client build refuses `**/*.server.*` files and
`@tanstack/react-start/server`. Add `import "@tanstack/react-start/server-only"` to a module that must never reach
the client but can't use the `.server` name.

### Server functions

```ts
export const get<Kind> = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator(<Kind>IdInput)            // any Standard Schema (Zod, ArkType, Effect via toStandardSchemaV1)
  .handler(({ data, context }) => get<Kind>Record(context.userId, data.id));
```

- `createServerFn` and `createMiddleware` from `@tanstack/react-start`; request helpers (`getRequest`,
  `getRequestHeaders`, `setResponseStatus`) from `@tanstack/react-start/server`.
- `GET` for reads, `POST` for changes. Changes return the updated record.
- Loaders call the function directly (`fn({ data })`); components use `useServerFn(fn)` or TanStack Query
  (`stack-data`).
- Pass the abort signal through where the API exposes it (client call options, middleware `.server({ signal })`);
  check the current handler context.

### Middleware

- Function middleware: `createMiddleware({ type: "function" }).server(({ next, context }) => next({ context: { … } }))`.
  The auth middleware from `stack-auth` adds `userId`.
- Request middleware (`createMiddleware()`): runs for every request, including server routes and SSR.
- Global middleware goes in `src/start.ts`: `createStart(() => ({ requestMiddleware: [...], functionMiddleware:
  [...] }))`. **Defining `src/start.ts` removes Start's automatic CSRF middleware**: add `createCsrfMiddleware()` from
  `@tanstack/react-start` to `requestMiddleware` yourself.

### Server routes

```ts
export const Route = createFileRoute("/api/<path>")({
  server: { handlers: { GET: async ({ request, params }) => Response.json(...) } },
});
```

`createFileRoute` from `@tanstack/react-router`. Use `server.middleware` for route-wide middleware. Use server routes
for webhooks, file downloads, auth handlers and RPC mounting, not for the app's own data reads (server functions do
that with less code).

### Errors

Throw the project's `AppError` (`stack-logging`). Map it once, in a function middleware or the error handling
`stack-logging` sets up, so unexpected errors become a generic message for the client. `notFound()` and `redirect()`
from `@tanstack/react-router` are for routing, not data errors inside functions.

## Next.js

### Files

| File | Holds |
|---|---|
| `src/server/<kind>.ts` with `import "server-only"` | data-access calls and server helpers |
| `src/app/<route>/actions.ts` with `"use server"` | server actions for that route |
| `src/app/api/<path>/route.ts` | route handlers (webhooks, external callers, auth and RPC handlers) |
| `src/proxy.ts` (Next.js 16+; `middleware.ts` before) | optimistic redirects, session refresh |

### Server components and actions

- Server components read data directly through server-only modules (or prefetch for TanStack Query, `stack-data`).
- Each server action is a public POST endpoint: validate input with the project's schema, check the session, scope
  by owner, inside the action itself. Proxy matchers can skip actions; never rely on proxy for access.
- `import "server-only"` is handled by Next.js; installing the `server-only` package is optional.

### Route handlers

- Export `GET`, `POST`, … from `route.ts`. `params` is a promise (`await params`).
- Validate the body with the project's schema; return `Response.json(...)` with the `AppError`'s status and code on
  failure.

### Proxy

`proxy.ts` exports `proxy(request)` (or default) and `config.matcher`; Node.js runtime by default. Use it for cheap
redirects only (signed-out users away from app pages). Codemod for older projects:
`pnpm dlx @next/codemod@canary middleware-to-proxy .`.

## Both

- The function or handler file stays thin: validate, session, call `packages/db` (or the server-only module), shape
  the response.
- No `fetch` from the server to its own API routes; call the function directly.

Re-check at run time: validator method name, middleware API, server route shape, Next.js proxy and route conventions.
