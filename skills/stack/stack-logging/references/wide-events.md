# Wide events, sampling, redaction, client and AI logging

How server code logs with evlog once it is wired. Checked 2026-12-02 against evlog 2.39; check again before writing
code. Docs: <https://www.evlog.dev/learn/wide-events>, <https://www.evlog.dev/learn/sampling>,
<https://www.evlog.dev/learn/redaction>, <https://www.evlog.dev/use-cases/client-logging>,
<https://www.evlog.dev/use-cases/ai-sdk/overview>.

## One event per operation

evlog emits one wide event per request (or job) with method, path, status, duration and request id. Code adds
context to it as it runs; it never prints separate log lines.

- Get the request's logger (accessor per framework in the `evlog-<framework>.md` files) and call
  `log.set({ … })` with grouped context: `{ user: { id, plan } }`, `{ <kind>: { id, action: 'update' } }`,
  `{ cache: { hit: true } }`. Group by subject; keep keys stable so dashboards can query them.
- Add the signed-in user's id once, in the auth middleware, so every event carries it.
- Record outcomes and counts, not payloads: `{ import: { rows: 1200, skipped: 3 } }`, not the rows.
- Errors: throw app errors (see [errors.md](errors.md)); evlog records them on the event. Call `log.error(error)`
  yourself only where a framework hides the throw (Start server functions answer `200`).
- Background work: `log.fork(...)` where the integration supports it (Hono, oRPC, Next.js); on TanStack Start it
  isn't available, so await the work inside the handler.
- Scripts and jobs: `createLogger({ job: '<name>' })`, `log.set(...)`, `log.emit()` ([evlog-standalone.md](evlog-standalone.md)).
- `log.debug()` for local detail; the `evlog/vite` plugin strips it from production builds on Vite-based apps.
- `log.audit()` for sensitive actions (role changes, deletes, exports) when the project needs an audit trail; see
  evlog's audit docs.

## Never log

- Secrets, tokens, passwords, API keys, session cookies, full request bodies.
- Personal data beyond an id unless there is a reason, stated in a comment.
- Whole records. Log ids and the fields that explain the outcome.

## Redaction

On by default in production (`NODE_ENV === 'production'`), off in development. Built-ins mask card numbers, emails,
IPv4 addresses, phone numbers, JWTs, bearer tokens and IBANs, and replace values under keys ending in `password`,
`secret` or `token`. Value-based credential detection (`apiKeys`, `privateKey`, `urlPassword`) is off in evlog 2 and
on in evlog 3; list it in `redact.builtins` to turn it on now. Add project paths with `redact.paths`
(e.g. `'**.ssn'`). Redaction is a safety net, not permission to log sensitive fields.

Sensitive headers (`authorization`, `cookie`, `x-api-key`, …) are filtered before any drain sees them.

## Sampling

Only when volume or cost asks for it; `all` (no sampling) is the right start.

```ts
sampling: {
  rates: { info: 25 },                   // keep 25% of successful requests
  keep: [{ status: 400 }, { duration: 1000 }], // always keep errors and slow requests
}
```

`evlog init --extras sampling --sampling low|medium|high` writes a preset (info kept at 50/25/10%). Tail rules
(`keep` in `evlog.config.ts`, or the `evlog:emit:keep` hook on Nitro) force-keep events by status, duration or
business fields. Record the chosen rates and why in `docs/stack.md`'s logging section.

## Client logging

Off by default. Add it only when the person wants browser events (errors, key actions) in the same destination.

- `initLog({ service: 'web' })` from `evlog/client` once at app start; `log.info({ action: … })` in handlers;
  `setIdentity({ userId })` after sign-in, `clearIdentity()` on sign-out.
- Next.js: `EvlogProvider` from `evlog/next/client` in the root layout.
- Sending to the server: the built-in transport posts one event per call to an ingest route (low volume), or
  `createHttpLogDrain` from `evlog/http` for batching. The ingest route must redact and rate-limit like any public
  endpoint. `evlog/browser` is deprecated (removed in evlog 3); use `evlog/http`.
- Never log form values or tokens from the browser.

## AI SDK

When `decisions.ai` is set and logging uses evlog, record each model call on the request's wide event:

- `createAILogger(log)` from `evlog/ai`, then pass `ai.wrap(model)` (a `"provider/model"` string or a provider model)
  as the `model` of `generateText` / `streamText`. Token usage, tool calls, finish reason and streaming timings land on
  the event under `ai`.
- Optional: a cost map (`createAILogger(log, { cost: { '<model>': { input, output } } })`, prices per million tokens
  looked up at run time) and `createEvlogIntegration(ai)` in the AI SDK's telemetry integrations for tool timings.
- Prompt and output capture is opt-in; leave it off unless the person asks, and never for personal data.
- `ai.wrap` accepts AI SDK v6 and v7 models (checked 2026-12-02). Check evlog's peer range for `ai` at install time.
