# evlog with Effect

For server code built on Effect's HTTP router (`decisions.effect` set). Checked 2026-12-02 against evlog 2.39
(<https://www.evlog.dev/integrate/frameworks/effect>).

**Beta.** `evlog/effect` needs Effect 4 and may change in a minor evlog release, including breaking changes; evlog's
docs advise pinning the evlog version. Tell the person and ask whether to pin it in the project's pnpm catalog (record
the choice and the reason in `docs/stack.md`), and read evlog's changelog before upgrading. If they'd rather not use a
beta, log through the host framework's integration instead.

## Wire it

1. `pnpm add evlog effect` (plus `@effect/platform-node` on Node); `evlog.config.ts`.
2. Provide `initLoggerLayer(toLoggerConfig(config))` to the server layer and `routerLayer(toMiddlewareOptions(config))`
   to the routes; pass `disableLogger: true` to `HttpRouter.serve` / `HttpRouter.toWebHandler`.
3. `loggerLayer()` so `Effect.log*` calls land on the current wide event.

## Use it

- In handlers: `const log = yield* EvlogLogger` (or `yield* useLogger<Fields>()` for typed fields), then `log.set(…)`.
- Jobs, queue consumers, alarms: wrap with `withLogger('<action>')`.
- Failures are recorded from the effect's `Cause`. Map app errors (tagged errors carrying `code`, `message`,
  `status`) to responses in one place, and mask everything else as in [errors.md](errors.md#masking).

## Check

Run the server, call a route and a failing route: one event each; the failing one shows the cause; the response hides
it unless it's an app error.
