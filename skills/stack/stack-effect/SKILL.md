---
name: stack-effect
description: Decides whether a project uses Effect and, if so, sets it up for server code (or the whole app on request) - services and layers, typed errors mapped to the project's AppError, retries and timeouts, concurrency, one runtime per server process, and running Effect inside TanStack Start server functions, Next.js, Hono, oRPC or Convex, with Effect Schema and evlog's Effect integration where they fit. Use when the backend has a lot of business logic, error handling, retries or concurrency, when someone asks about Effect or Effect-TS, or when adding Effect services, layers or a ManagedRuntime to an existing project.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Effect

Effect is not used by default. This skill decides with the person whether it earns its place, then sets it up so
Effect code stays inside server modules and meets the rest of the stack at clear edges: the framework entry point,
the validation library, the error type and the logger. Server entry points come from `stack-api`, data access from
`stack-db`, the `AppError` type and logging from `stack-logging`, validation from `stack-validation`.

| Reference | Use |
|---|---|
| [integrations.md](references/integrations.md) | Running Effect from TanStack Start, Next.js, Hono, oRPC/tRPC, Convex; evlog's Effect integration |
| [patterns.md](references/patterns.md) | Services and layers, errors, retries and timeouts, concurrency, testing, Effect 4 names |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.effect`, `decisions.validation`,
   `decisions.backend`, `decisions.api`, `decisions.database`, `decisions.logging`, `project.tier`, `layout`.
2. `effect` missing or listed in `deferred` → decide it with the person (below, using the `stack-advisor` comparison
   method). `effect: not-needed` → don't suggest it again unless the person raises it.
3. Check the current Effect docs (<https://effect.website/docs>, Context7) before writing code. Effect 4 became stable
   on 2026-10-01 and renamed many APIs; most examples online are Effect 3. Run `pnpm view effect dist-tags` and use
   the docs for the major on `latest`.

## Deciding

Suggest Effect only when several of these are true; otherwise recommend plain TypeScript with the project's
`AppError`:

| Signal | Example |
|---|---|
| A lot of business logic on the server | multi-step workflows, pricing rules, imports, sync jobs |
| Error handling matters per failure | different recovery for not found, rate limited, provider down |
| Retries, timeouts, backoff | calling flaky third-party APIs, webhooks out |
| Concurrency | fan-out with limits, queues, background processing, cancellation |
| Resource handling | connections, files, clients that must be closed |

Costs to state: a learning curve for everyone touching the code, a second style next to plain async code at the edges,
and fewer examples for Effect 4 than Effect 3. A `poc` rarely needs it.

| `scope` | Means |
|---|---|
| `server` (default when adopted) | Effect only in server modules and packages (`packages/*`, `*.server.ts`, Hono, Convex actions). Never imported by client code. |
| `full` | Also in client code. Only when the person asks. |

Validation: Effect Schema is the natural fit once Effect is adopted (`validation: effect-schema`), but switching an
existing validation choice is a separate decision. Ask; keeping Zod or ArkType at the boundaries works.

## Steps

1. Agree `effect` (`scope`) and the validation question; record them before writing code.
2. Install `effect` (and a platform package such as `@effect/platform-node` only if Effect's HTTP or platform APIs are
   used) in the packages that use it, through the pnpm catalog.
3. Create the server's services and one application layer, following [patterns.md](references/patterns.md): a
   service per external dependency (database, email, payment provider, HTTP client), each with a live layer.
4. Create **one runtime per server process** (`ManagedRuntime.make(AppLayer)`) in a server-only module, and run
   programs from entry points as [integrations.md](references/integrations.md) shows for each framework.
5. Map errors at the edge: tagged Effect errors become the project's `AppError` (by `code`) in one function used by
   every entry point.
6. Logging: keep evlog's framework integration at the entry point; add `evlog/effect` only after checking its status
   (beta on 2026-12-02) and asking ([integrations.md](references/integrations.md#evlog)).
7. Convert one real workflow (the one that motivated Effect) end to end, with a test, before spreading the pattern.
8. Add the project's Effect conventions to `docs/data-and-server.md`: where services live, how entry points run
   programs, how errors map.

## Rules

- **Effect stays behind the entry point.** Server functions, routes and procedures call `runtime.runPromise(...)`;
  their signatures, inputs and outputs stay plain so clients and other skills don't need Effect.
- **One runtime per process,** built once at module scope from one application layer; not per request.
- **Errors are typed inside, `AppError` outside.** Expected failures are tagged errors in the error channel; defects
  (bugs) are not caught and mapped to user messages. The boundary maps tags to `AppError` codes.
- **No `Effect.runPromise` deep inside Effect code.** Compose effects; run them only at the edge.
- **Retries only for retryable failures** (timeouts, 5xx, rate limits), with a capped schedule and a timeout; never
  for validation or not-found.
- **Bounded concurrency** (`{ concurrency: n }`) for fan-out; never unbounded over user-controlled lists.
- **Scope: server** means no `effect` import reachable from client bundles; check after building.
- **Effect 4 names.** Don't copy Effect 3 code without translating it ([patterns.md](references/patterns.md#effect-4-names)).

## Check

| Check | Passing looks like |
|---|---|
| `pnpm check-types`, `pnpm build` | pass |
| Search client code (`apps/*/src` outside server modules) for `from "effect"` with `scope: server` | none |
| The converted workflow's test (`@effect/vitest` or the project's runner) | passes, including a failure path mapped to the right `AppError` code |
| Trigger an expected failure through the entry point | client gets the `AppError` message and code; logs show the tagged cause |
| Trigger a retryable failure (mocked) | retried within the schedule, then a clear error |

Fix failures before reporting done.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.effect` as `{ scope: server }` or `{ scope: full }`, or `effect: not-needed`; and
  `decisions.validation` if it changed.
- Section `## Effect`: which signals justified it, the scope, Effect major in use, whether `evlog/effect` is used,
  when to revisit. For `not-needed`, one line saying why.
- A dated line under `## Changes`, e.g. `- 2026-12-02: Effect adopted for server code by stack-effect.`
