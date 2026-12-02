# evlog with Hono

For `apps/server` when `backend` includes `hono`. Checked 2026-12-02 against evlog 2.39
(<https://www.evlog.dev/integrate/frameworks/hono>).

## Wire it

1. In the server app: `pnpm add evlog`, then `pnpm exec evlog init --dry-run`, read the plan, run it (with
   `--no-agents`). It writes `evlog.config.ts` and `src/evlog.ts`, which starts the logger
   (`initLogger(toLoggerConfig(config))`) and exports `evlogMiddleware = evlog(toMiddlewareOptions(config))` from
   `evlog/hono`. Delete any `.env.example`; declare variables in `.env.schema`.
2. In the app entry, before the routes (the CLI leaves this to you):

   ```ts
   const app = new Hono<EvlogVariables>() // type from 'evlog/hono'
   app.use(evlogMiddleware)
   ```

## Use it

- In handlers: `c.get('log').set({ … })`. Deeper in the call stack: `useLogger()` from `evlog/hono`.
- Background work after the response: `c.get('log').fork('<name>', async () => { … })`.

## Errors and masking

One `app.onError` for the whole app:

```ts
app.onError((error, c) => {
  c.get('log').error(error)
  if (!isAppError(error)) {
    return c.json({ message: appErrors.INTERNAL().message, data: { code: 'app.INTERNAL' } }, 500)
  }
  const { message, status, code, why, fix, link, data } = parseError(error)
  return c.json({ message, status, data: { ...data, code, why, fix, link } }, status as ContentfulStatusCode)
})
```

Keep the response shape the same as evlog's other integrations (`{ message, status, data: { code, why, fix, … } }`)
so web and native clients read every error with `parseError`. `ContentfulStatusCode` comes from
`hono/utils/http-status`.

## Check

- Start the server, call a route: one event per request with your fields.
- A route that throws a plain `Error` answers `500` with the generic message; the event has the original error.
