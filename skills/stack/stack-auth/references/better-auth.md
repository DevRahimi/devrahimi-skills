# Better Auth

For `auth: better-auth`. Docs: <https://www.better-auth.com/docs/installation>,
<https://www.better-auth.com/docs/adapters/drizzle>, <https://www.better-auth.com/docs/concepts/cli>,
<https://www.better-auth.com/docs/integrations/tanstack>, <https://www.better-auth.com/docs/integrations/next>,
<https://www.better-auth.com/docs/integrations/expo>, Convex: <https://labs.convex.dev/better-auth>. Better Auth
also ships an agent skill and an MCP server; check its docs. Facts below checked 2026-12-02.

Two setups, chosen by `decisions.database.engine`:

| Engine | Config lives in | Tables |
|---|---|---|
| Postgres or SQLite with Drizzle | `packages/auth` | generated into `packages/db/src/schema/auth.ts` |
| Convex | `packages/backend/convex/auth.ts` (Convex component) | managed by the component |

## A. With Drizzle (`packages/auth`)

### Install

```bash
pnpm --filter <scope>/auth add better-auth @better-auth/drizzle-adapter
pnpm --filter <scope>/auth add <scope>/db --workspace
```

On 2026-12-02 the Drizzle adapter was its own package, `@better-auth/drizzle-adapter` (the old
`better-auth/adapters/drizzle` path still worked). Use the import the adapter page shows. `better-auth` goes in the
catalog: apps import its client.

### Config

`packages/auth/src/auth.ts`, server-only, exports `auth`:

- `betterAuth({ database: drizzleAdapter(db, { provider: "pg" | "sqlite", schema }), … })`, with `db` and `schema`
  from `<scope>/db`.
- Only the sign-in methods the person asked for (`emailAndPassword`, `socialProviders.<name>`, plugins).
- `trustedOrigins`: local, preview and production web origins, plus the native scheme when Expo is used.
- The framework cookie plugin **last** in `plugins`: `tanstackStartCookies()` from `better-auth/tanstack-start`, or
  `nextCookies()` from `better-auth/next-js`.
- With evlog logging, add evlog's Better Auth integration (`evlog/better-auth`) as `stack-logging` describes.

`package.json` `exports`: `".": "./src/auth.ts"`, plus `"./client": "./src/client.ts"` if shared client plugins are
exported for several apps.

### Env (`packages/auth/.env.schema`)

`BETTER_AUTH_SECRET` (sensitive; generate with `pnpm dlx auth@latest secret` or 32 random bytes), `BETTER_AUTH_URL`
(the web app's base URL), and each OAuth provider's client id and secret. Apps that run auth import this schema.

### Tables

The CLI package was renamed: `auth` (the old `@better-auth/cli` is deprecated; checked 2026-12-02).

```bash
pnpm --filter <scope>/auth exec varlock run -- pnpm dlx auth@latest generate \
  --config ./src/auth.ts --output ../db/src/schema/auth.ts --yes
pnpm db:generate && pnpm db:migrate     # or db:push on a poc
```

- `generate` writes Drizzle tables for the enabled features and plugins. Re-run it after adding a plugin or field.
- `auth migrate` only works with Better Auth's built-in Kysely adapter; with Drizzle, drizzle-kit owns migrations.
- Re-export the generated tables from `packages/db/src/schema/index.ts`. Owned tables reference `user.id`.

### TanStack Start

1. Handler: `apps/web/src/routes/api/auth/$.ts`, `createFileRoute("/api/auth/$")({ server: { handlers: { GET, POST
   } } })`, each returning `auth.handler(request)`.
2. Session helper (`*.server.ts` or a server function): `auth.api.getSession({ headers: getRequestHeaders() })`, with
   `getRequestHeaders` from `@tanstack/react-start/server`.
3. Auth function middleware: `createMiddleware({ type: "function" }).server(async ({ next }) => …)` loads the session,
   throws the unauthenticated `AppError` when it's null, and calls `next({ context: { userId: session.user.id } })`.
   Protected server functions use `.middleware([authMiddleware])`.
4. Protected pages: a pathless layout route whose `beforeLoad` calls a `getSession` server function and throws
   `redirect({ to: "/sign-in", search: { redirect: location.href } })` when signed out.

### Next.js

1. Handler: `app/api/auth/[...all]/route.ts`, `export const { GET, POST } = toNextJsHandler(auth)` from
   `better-auth/next-js`.
2. Server checks: `auth.api.getSession({ headers: await headers() })` in server components, route handlers and every
   server action.
3. `proxy.ts` (Next.js 16+; `middleware.ts` before): optional optimistic redirect with `getSessionCookie(request)`
   from `better-auth/cookies`. It only checks the cookie exists; never rely on it for access.

### Hono (`apps/server`)

Mount the handler on `/api/auth/*` (`auth.handler(c.req.raw)`) and read the session from `c.req.raw.headers`, following
Better Auth's Hono integration page. Configure CORS with `credentials: true` for the web origin when the web app calls
the server cross-origin.

## B. With Convex (`@convex-dev/better-auth`)

0.x on 2026-12-02, with a narrow peer range for `better-auth` (`>=1.7.25 <1.8.0` then). Install the `better-auth`
version range its docs give, not just the latest, and re-check the range on every upgrade.

Pieces (follow the framework guide for the current file contents):

| File | Holds |
|---|---|
| `convex/convex.config.ts` | `app.use(betterAuth)` from `@convex-dev/better-auth/convex.config` |
| `convex/auth.config.ts` | `providers: [getAuthConfigProvider()]` from `@convex-dev/better-auth/auth-config` |
| `convex/auth.ts` | `authComponent = createClient<DataModel>(components.betterAuth)`; `createAuth(ctx)` returning `betterAuth({ database: authComponent.adapter(ctx), plugins: [convex({ authConfig }), …] })` (`betterAuth` from `better-auth/minimal`) |
| `convex/http.ts` | `authComponent.registerRoutes(http, createAuth)` |
| web app | `convexBetterAuthReactStart(...)` from `@convex-dev/better-auth/react-start` (TanStack Start) or the `./nextjs` helpers; `ConvexBetterAuthProvider`; client plugin `convexClient()` |

- Env on the Convex deployment: `BETTER_AUTH_SECRET`, `SITE_URL` (`convex env set`). The web app needs the Convex
  deployment URL and its `.convex.site` URL as public items.
- Vite apps need `ssr.noExternal: ["@convex-dev/better-auth"]` (checked 2026-12-02).
- Convex functions get the user through the component (`authComponent.getAuthUser(ctx)` or
  `ctx.auth.getUserIdentity()`; check the docs) and scope every query to it.

## Client (both setups)

Each app creates its own client: `createAuthClient({ baseURL })` from `better-auth/react`, in
`src/lib/auth-client.ts`. `authClient.useSession()` shows signed-in state; `authClient.signIn.*`, `signOut()`.
After sign-out, clear the TanStack Query cache.

## Expo

- Server: `expo()` from `@better-auth/expo` in `plugins`; `trustedOrigins` includes `"<scheme>://"`, and the
  `exp://` patterns from the docs **only in development**.
- App: `createAuthClient({ baseURL, plugins: [expoClient({ scheme, storagePrefix, storage: SecureStore })] })` with
  `expoClient` from `@better-auth/expo/client`. Install `expo-secure-store` and `expo-network` with
  `pnpm --filter <scope>/native exec expo install …`; social sign-in also needs `expo-linking`, `expo-web-browser`,
  `expo-constants`.
- Calls from the app to the API send the cookie from `authClient.getCookie()` with `credentials: "omit"`.

## Check

- `generate` leaves no diff after a second run; migrations applied.
- Sign up and sign in through the handler; `getSession` returns the user on the server.
- A protected server function called signed out returns the unauthenticated error.

Re-check at run time: adapter package, CLI name and flags, framework handler APIs, Convex component peer range.
