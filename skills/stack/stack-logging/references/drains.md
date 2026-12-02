# Drains (where logs go)

`decisions.logging.drain` names the destination. evlog's drains ship inside the `evlog` package; no extra installs.
Checked 2026-12-02 against evlog 2.39 (<https://www.evlog.dev/integrate/adapters/overview>). Prices and limits
change: look them up at run time (`stack-advisor` compares them with dates).

| `drain` | Import | Variables (declare in `.env.schema`, sensitive unless noted) | Notes |
|---|---|---|---|
| `none` | – | – | Pretty console in development, JSON to stdout in production: the host's logs. Local files with `createFsDrain()` from `evlog/fs` (`.evlog/logs`, read with `evlog logs`) are handy in development. |
| `axiom` | `createAxiomDrain` from `evlog/axiom` | `AXIOM_API_KEY` (an API token with ingest permission, not a personal token), `AXIOM_DATASET` (not secret) | `AXIOM_TOKEN` is a legacy alias, removed in evlog 3 |
| `sentry` | `createSentryDrain` from `evlog/sentry` | `SENTRY_DSN` | `createSentryDrain({ issues: true })` also opens Sentry issues for errors; leave `issues` off if a Sentry SDK already reports errors, or each error is reported twice |
| `posthog` | `createPostHogDrain` from `evlog/posthog` | `POSTHOG_API_KEY`; `POSTHOG_HOST` for EU or self-hosted (not secret) | Sends to PostHog Logs |
| `better-stack` | `createBetterStackDrain` from `evlog/better-stack` | `BETTER_STACK_API_KEY` (the source token) | `BETTER_STACK_SOURCE_TOKEN` is a legacy alias, removed in evlog 3 |
| `otlp` | `createOTLPDrain` from `evlog/otlp` | `OTLP_ENDPOINT` (or the standard `OTEL_EXPORTER_OTLP_ENDPOINT`), `OTLP_HEADERS` / `OTEL_EXPORTER_OTLP_HEADERS` for auth | Any OpenTelemetry collector (Grafana, Honeycomb, Datadog, …) |

evlog also ships Datadog, HyperDX, Loki, ClickHouse and Sazabi drains; using one means an off-list value in
`docs/stack.md`.

## Wiring

1. Declare the variables in the `.env.schema` of the app that runs the server code (`stack-env`), run
   `pnpm env:generate`, and ask the person for the values. Hand the list to `stack-deploy` for the host.
2. Pass values explicitly from the generated env module when the drain takes options
   (`createAxiomDrain({ apiKey: ENV.AXIOM_API_KEY, dataset: ENV.AXIOM_DATASET })`). Every drain can also read its
   variables by itself; explicit options keep the "env only through Varlock" rule visible.
3. Set the drain in `evlog.config.ts`, chosen by environment: local files or nothing in development, the destination
   in deployed environments. Branch on the project's environment flag from the env module (`APP_ENV`) when the
   config can import it; if the evlog CLI or the framework loads the config before Varlock and the import fails,
   keep evlog's generated `process.env.NODE_ENV` branch with a one-line comment saying why.
4. Production: wrap network drains in a batching pipeline (`createDrainPipeline` from `evlog/pipeline`, or
   `evlog init --extras pipeline`) and flush on shutdown where the framework doesn't do it for you. On Cloudflare
   Workers and Vercel Edge, evlog uses `waitUntil()` itself.
5. Several destinations: compose drains (`Promise.allSettled([a(ctx), b(ctx)])`) or pick several in `evlog init`.

## Check

- Trigger one request and one deliberate error in a deployed preview; both appear in the destination with the
  request id, user id and error `code`.
- No secret, cookie or authorization header appears in the event.
- Missing variables: the drain sends nothing. `evlog doctor` reports what it finds.
