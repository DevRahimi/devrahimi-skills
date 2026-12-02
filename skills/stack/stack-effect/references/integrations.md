# Running Effect inside the stack

Docs: runtime <https://effect.website/docs/v4/runtime>, HTTP router
<https://effect.website/docs/v4/api/effect/http/HttpRouter>, evlog <https://www.evlog.dev/integrate/frameworks/effect>,
Confect <https://confect.dev>. Facts below checked 2026-12-02. None of the frameworks below had an official Effect
adapter on that date; the pattern is the same everywhere: one runtime per process, run at the entry point, map errors
at the edge.

## The runtime

`runtime.ts` (server-only module):

```ts
export const runtime = ManagedRuntime.make(AppLayer);
```

- Built once per process at module scope; layers are created on first use and shared across requests.
- Run programs with `runtime.runPromise(program)`. Pass the request's abort signal when the API accepts one
  (`runPromise(program, { signal })` on Effect 3; check the v4 signature) so cancelled requests interrupt the work.
- Long-running servers call `runtime.dispose()` on shutdown (`SIGTERM`) to release resources. Serverless functions
  leave it to the platform.

A shared helper keeps entry points short:

```ts
export const run = <A, E>(program: Effect.Effect<A, E, AppServices>) =>
  runtime.runPromise(program.pipe(Effect.catch(toAppError /* fails with AppError */)));
```

(`toAppError` from [patterns.md](patterns.md#errors); the exact combinator depends on whether `AppError` is thrown or
returned in the project.)

## TanStack Start

- Server functions stay plain: `.middleware([authMiddleware]).validator(Input).handler(({ data, context }) =>
  run(<workflow>(context.userId, data)))`.
- The runtime and workflows live in `*.server.ts` files or server-only packages, so import protection keeps them out
  of the client bundle.
- With `validation: effect-schema`, pass `Schema.toStandardSchemaV1(Input)` to `.validator()`.

## Next.js

Same helper inside route handlers and server actions, in modules marked `import "server-only"`. Check the session
before running the program; pass `userId` in.

## Hono

- Call `run(...)` inside route handlers; `app.onError` handles the resulting `AppError`.
- To build the HTTP layer in Effect itself (`HttpApi` from `effect/http-api`), turn it into a fetch handler with
  `HttpRouter.toWebHandler(layer)` (returns `{ handler, dispose }`) and mount it with `app.mount(path, handler)`.
  `effect/http` was marked unstable on 2026-12-02; use it only when the person wants the API defined in Effect, and
  record it with `stack-api` (an `api` value outside the vocabulary goes under `off-list`).

## oRPC / tRPC

Procedures call `run(...)` in their handler. Context (`userId`) comes from the RPC context; errors mapped to `AppError`
are then converted to the RPC error type by the existing middleware (`stack-api`).

## Convex

- Queries and mutations must be deterministic and can't do I/O: use Effect there only for pure logic, if at all.
- Actions (third-party calls, retries, concurrency) are where Effect pays off: build the program with its layers and
  run it per call (`Effect.runPromise(program.pipe(Effect.provide(ActionLayer)))`), reading env the Convex way.
  Module-level runtimes aren't guaranteed to survive between invocations.
- Database access stays `ctx.runQuery` / `ctx.runMutation` on internal functions, wrapped in a service that takes
  `ctx`.
- **Confect** (community, `@confect/*` packages on 2026-12-02) defines Convex functions with Effect and Effect Schema.
  It pinned a narrower `effect` range than the latest (`~4.1` vs 4.2 then). Only with the person's agreement; note it
  in the `## Effect` section of `docs/stack.md`.

## evlog

- evlog's framework integrations (`stack-logging`) stay at the entry point and log every request with its errors.
  Errors mapped to `AppError` carry `why`/`fix`, so they log well without Effect-specific setup.
- `evlog/effect` adds an Effect logger layer, request middleware for Effect HTTP and per-fiber log context
  (`EvlogLogger`, `useLogger`, `withLogger`, `loggerLayer`, `initLoggerLayer`, `evlog(...)`). On 2026-12-02 it was
  marked **beta**, required Effect 4 (`effect ^4.1.2` peer) and evlog's docs said to pass `disableLogger: true` to
  `toWebHandler` when using its middleware. Check its status and the evlog major (3 was in beta, GA planned
  2027-01-18), then ask before adopting; note it in `docs/stack.md`.
- Without `evlog/effect`, add context inside Effect code through the request logger the framework integration gives
  (passed in as a service), not through `console`.

Re-check at run time: runtime and `runPromise` options, `effect/http` stability, evlog's Effect page, Confect's peer
range.
