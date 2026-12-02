# evlog with Next.js (App Router)

Checked 2026-12-02 against evlog 2.39 (<https://www.evlog.dev/integrate/frameworks/nextjs>).

## Wire it

1. In the web app: `pnpm add evlog`, then `pnpm exec evlog init --dry-run`, read the plan, run it (with
   `--no-agents`). It writes `evlog.config.ts`, `instrumentation.ts` and `lib/evlog.ts` (under `src/` when the app
   uses it). Delete any `.env.example` it writes; declare variables in `.env.schema` ([drains.md](drains.md)).
2. `lib/evlog.ts` exports the request helpers built from the config:
   `export const { withEvlog, useLogger, log, createError } = createEvlog(config)` (from `evlog/next`).
3. `instrumentation.ts` starts the logger at server start and reports unhandled errors from every route, including
   server components (`register`, `onRequestError`). Keep Node-only drains out of it: use
   `defineNodeInstrumentation` from `evlog/next/instrumentation` there, and put Node-only drains in `lib/evlog.ts`.
4. Optional: `evlogMiddleware()` from `evlog/next` in `proxy.ts` (older Next.js: `middleware.ts`) to share the request
   id and start time with handlers.

## Use it

- Wrap every route handler and server action: `export const POST = withEvlog(async (request) => { … })`.
  Next.js has no ambient request logger; an unwrapped handler logs nothing.
- Inside: `const log = useLogger(); log.set({ … })`.
- Throw app errors ([errors.md](errors.md)); `withEvlog` returns them as JSON
  (`{ message, status, data: { code, why, fix, link } }`). Clients read them with `parseError`.

## Masking

- Route handlers: confirm in development and in a production build what `withEvlog` returns for a plain `Error`. If
  the body includes the original message, catch non-app errors in the handler wrapper the project uses and throw
  `appErrors.INTERNAL()` instead (after `log.error(error)`).
- Server actions: Next.js hides thrown error messages in production builds, so expected failures are returned as
  values (`{ ok: false, error: { code, message, data } }`) and unexpected ones are thrown (logged by `withEvlog` and
  `onRequestError`).
- Server components: errors go to `error.tsx` boundaries; show `messageOf(error, fallback)` there, never
  `error.message` directly.

## Client

`EvlogProvider` from `evlog/next/client` in the root layout and `log` from the same entry in client components, only
when client logging is wanted ([wide-events.md](wide-events.md#client-logging)).

## Check

- `pnpm dev`, call a wrapped handler: one event per request with your fields.
- Throw a plain `Error` in a handler and in an action: the browser sees the generic message; the terminal shows the
  original on the event.
- `pnpm build && pnpm start`: events print as JSON with redaction on; `pnpm exec evlog doctor` passes.
