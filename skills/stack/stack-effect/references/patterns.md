# Effect patterns (Effect 4)

Docs: <https://effect.website/docs>, migration guides
<https://github.com/Effect-TS/effect/tree/main/migration>, retrying
<https://effect.website/docs/v4/error-management/retrying>, runtime <https://effect.website/docs/v4/runtime>. Facts
below checked 2026-12-02 against Effect 4.2. Check each API in the docs for the installed version before using it.

## Effect 4 names

Translate any Effect 3 example before using it:

| Effect 3 | Effect 4 |
|---|---|
| `Context.Tag` / `Effect.Service` (with `Default` layer) | `Context.Service` (no generated layer; write `static readonly layer`) |
| `dependencies` option on services | `Layer.provide` |
| `Effect.catchAll` / `catchAllCause` / `catchSome` | `Effect.catch` / `catchCause` / `catchFilter` (`catchTag`, `catchTags`, `catchIf` unchanged) |
| `Either`, `Effect.either` | `Result`, `Effect.result` |
| `FiberRef` | `Context.Reference` |
| `Runtime<R>` | removed; use `ManagedRuntime` |
| `@effect/schema` | `Schema` from `effect` |
| `@effect/platform` HTTP modules | `effect/http`, `effect/http-api` (marked unstable: may change in minors) |

## Layout

```
packages/<area>/src/effect/       or apps/server/src/effect/
  services/<Name>.ts              one service per external dependency
  errors.ts                       tagged errors for the domain
  layer.ts                        AppLayer = all live layers merged and provided
  runtime.ts                      runtime = ManagedRuntime.make(AppLayer), server-only
  workflows/<name>.ts             programs built with Effect.gen / Effect.fn
```

## Services and layers

```ts
class Mailer extends Context.Service<Mailer>()("Mailer", {
  make: Effect.gen(function* () {
    // read config, create the client once
    return { send: (to: string, body: string) => Effect.tryPromise(() => /* provider call */) };
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
```

- A service wraps each external dependency (database access functions from `packages/db`, email, payments, HTTP
  APIs). Workflows depend on services, not on clients directly, so tests swap layers.
- Config comes from the generated env module (`stack-env`), read inside `make`; never `process.env`.
- Resources that need closing are acquired in a scoped layer and released when the runtime is disposed.
- `AppLayer` merges every live layer and provides their dependencies with `Layer.provide`.

## Errors

- Domain failures are tagged errors: `class <Kind>NotFound extends Data.TaggedError("<Kind>NotFound")<{ id: string }>
  {}` (or `Schema.TaggedError` when the error must be serialised).
- Wrap promise APIs with `Effect.tryPromise({ try, catch: (cause) => new ProviderError({ cause }) })` so failures are
  typed.
- One function maps tags to the project's `AppError` at the edge, for example `<Kind>NotFound` → code `not_found`,
  status 404, the user-facing sentence, plus evlog's `why`/`fix` (`stack-logging` defines the shape). Unknown tags and
  defects map to the internal error and are logged with their cause.
- Recover locally with `Effect.catchTag` / `catchTags` only where there is a real fallback.

## Retries, timeouts, concurrency

- Retry only retryable failures, capped: `Effect.retry({ schedule: Schedule.exponential("200 millis"), times: 3,
  while: (e) => e.retryable })` (check option names for the installed version). `times` counts retries after the
  first attempt.
- Put a timeout on every external call (`Effect.timeout`) so a hung provider doesn't hang a request.
- Fan-out: `Effect.forEach(items, fn, { concurrency: 5 })`; the list is bounded by validation before it gets here.
- Request handlers get cancellation for free when the runtime runs with the request's abort signal (see
  [integrations.md](integrations.md)).

## Workflows

- `Effect.fn("<name>")(function* (input) { … })` for named, traced functions; `Effect.gen` for one-off programs.
- Inputs arrive already validated (Effect Schema decode, or the project's library at the boundary).
- Keep side effects in services; workflows decide and orchestrate.

## Testing

`@effect/vitest` (separate package) runs effects in tests; provide test layers (built with `Layer.succeed`; check its
v4 signature) instead of the live ones. Test the error mapping function directly with each tag.
