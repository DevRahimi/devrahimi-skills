# evlog with Cloudflare Workers

For server code deployed as a plain Worker (not through a framework that has its own evlog integration). Checked
2026-12-02 against evlog 2.39 (<https://www.evlog.dev/integrate/frameworks/cloudflare-workers>). TanStack Start on
Cloudflare still uses the Nitro module in [evlog-tanstack-start.md](evlog-tanstack-start.md); check that the
Cloudflare build supports `AsyncLocalStorage` (the `nodejs_compat` flag) before relying on `useRequest()`.

## Wire it

1. `pnpm add evlog`; `evlog.config.ts` with `defineEvlog({ service, drain, … })`.
2. Entry:

   ```ts
   initWorkersLogger(toLoggerConfig(config))       // from 'evlog/workers'
   export default withEvlog(async (request, env, ctx, log) => {
     log.set({ … })
     return Response.json({ ok: true })
   }, toMiddlewareOptions(config))
   ```

   `withEvlog` emits the event for you. Use `defineWorkerFetch` only if you want to call `log.emit()` yourself.
3. Drains run through `waitUntil()` automatically. Secrets come from the Worker's env bindings; declare them in the
   `.env.schema` that `stack-env` uses for the Worker and pass them to the drain explicitly when the drain needs them
   at request time.

## Errors and masking

Catch inside the handler: app errors become JSON with evlog's shape (`parseError`); anything else is logged with
`log.error(error)` and answered with `appErrors.INTERNAL()`'s message and status 500.

## Check

`wrangler dev` (or the project's dev script), call the Worker: one event per request; a plain `Error` returns the
generic message.
