# Hono server (`apps/server`)

For `backend` containing `hono`. Only after question 3 in `SKILL.md` got a yes. Docs:
<https://hono.dev/docs/getting-started/basic>, <https://hono.dev/docs/guides/rpc>,
<https://hono.dev/docs/guides/validation>, <https://hono.dev/docs/middleware/builtin/cors>, hosts:
<https://vercel.com/docs/frameworks/backend/hono>, <https://hono.dev/docs/getting-started/cloudflare-workers>,
<https://hono.dev/docs/getting-started/nodejs>. Facts below checked 2026-12-02 (Hono 4; 5 was a release candidate).

## Create

1. Pick the template for `decisions.hosting.server` (ask and record with `stack-deploy` if unset):

   | Host | Template | Entry |
   |---|---|---|
   | Vercel | `vercel` | default-export the app from `src/index.ts` (or another file name Vercel detects); zero-config, runs on Vercel Functions |
   | Cloudflare | `cloudflare-workers` (or `cloudflare-workers+vite`) | `export default app`, `wrangler.jsonc` |
   | Node (long-running, websockets) | `nodejs` | `serve(app)` from `@hono/node-server` |

2. `pnpm create hono@latest apps/server` with that template (check `--help` for non-interactive flags), then make it a
   workspace package: name `<scope>/server`, remove its lockfile, scripts `dev`, `build`, `check-types` to match the
   root turbo tasks, shared deps through the catalog.
3. Env: `apps/server/.env.schema` imports the schemas of packages it runs (`db`, `auth`, `api`); load Varlock as
   `stack-env`'s `node.md` says for the host.

## Structure

```
apps/server/src/
  index.ts          app = new Hono(); middleware; app.route(...) per area; export default / serve
  routes/<area>.ts  routes for one area, chained so types flow to the client
  middleware/       auth (session -> c.set("userId")), errors
```

- CORS: `cors({ origin: [<web origins>], credentials: true })` from `hono/cors`, only the listed origins.
- Auth: mount the auth handler if auth runs here (`stack-auth`), and a middleware that reads the session and sets
  `userId`; protected routes reject without it.
- Validation: `sValidator(target, schema)` from `@hono/standard-validator` (any Standard Schema), or
  `zValidator` from `@hono/zod-validator` with Zod.
- Errors: `app.onError` turns the project's `AppError` into JSON with its status and code; anything else becomes a
  generic 500 (logged). With evlog, use `evlog/hono` per `stack-logging` instead of custom logging middleware.
- RPC library (`orpc`/`trpc`): mount its handler here (see those references) and skip the Hono typed client.

## Typed client when there's no RPC library

- Export the type of the chained routes: `const routes = app.route("/<area>", <area>Routes); export type AppType =
  typeof routes`. Handlers must be chained (`.get().post()`) for types to infer.
- Clients: `hc<AppType>(baseUrl)` from `hono/client` in web and native. Export only the type from `apps/server`
  (`exports` with a types-only entry, or a `packages/api` that re-exports it); never bundle server code into clients.
- Monorepo: `strict: true` in both tsconfigs and one `hono` version (catalog). If the editor gets slow, compile the
  server's types with `tsc` as Hono's RPC guide describes.

## Deployment notes

- Vercel: separate Vercel project with root `apps/server`; long tasks stay within the function duration limit.
- Cloudflare: Workers bindings (D1, R2) come from `c.env`; use `@varlock/cloudflare-integration` for env.
- Node: needs a host that runs processes (container or VM); handle `SIGTERM` for graceful shutdown.
- Hand domains, env and previews to `stack-deploy`; add the server's URL to the web and native env schemas.

Re-check at run time: template names, host entry conventions, `@hono/node-server` major.
