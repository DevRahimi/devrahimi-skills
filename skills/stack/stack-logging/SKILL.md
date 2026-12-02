---
name: stack-logging
description: Sets up server logging with evlog (one wide event per request, structured errors, drains to Axiom, Sentry, PostHog, Better Stack or OTLP) for TanStack Start, Next.js, Hono, oRPC, Cloudflare Workers, Effect and scripts, and defines the project's single app error type (code, message for people, status, why, fix), how it crosses the network, and how unexpected errors are masked. Use when adding logging or observability, choosing or wiring a log destination, running evlog init, defining or changing error handling, error codes or error messages shown to people, when errors leak to the browser or get lost, or when logs are noisy, missing context, or expose secrets.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Logging and errors

Wires evlog into every piece of server code the project owns, sends events to the chosen destination, and defines the
project's one error type: the errors people are meant to read, recognised by `code`, carried to the browser, with
everything else logged and masked. It does not choose the destination (`stack-advisor` compares them with prices) or
set up env (`stack-env`) or hosting (`stack-deploy`); `stack-data` and `stack-ai` build on the error type defined here.

| File | Use |
|---|---|
| [errors.md](references/errors.md) | The app error type, codes, `messageOf`, crossing the network, masking |
| [wide-events.md](references/wide-events.md) | What to log, redaction, sampling, client logging, AI SDK |
| [drains.md](references/drains.md) | Destinations, their variables, wiring per environment |
| [evlog-tanstack-start.md](references/evlog-tanstack-start.md) | Start: Nitro module, root error handler, server-function errors |
| [evlog-nextjs.md](references/evlog-nextjs.md) | Next.js: `createEvlog`, `withEvlog`, instrumentation |
| [evlog-hono.md](references/evlog-hono.md) | Hono: middleware, `onError` |
| [evlog-orpc.md](references/evlog-orpc.md) | oRPC: base procedure, handler wrapper |
| [evlog-workers.md](references/evlog-workers.md) | Plain Cloudflare Workers |
| [evlog-effect.md](references/evlog-effect.md) | Effect HTTP (beta) |
| [evlog-standalone.md](references/evlog-standalone.md) | Scripts, jobs, other frameworks |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.logging`, `decisions.web`, `decisions.backend`,
   `decisions.api`, `decisions.effect`, `decisions.hosting`, `decisions.ai`, `decisions.auth`, `layout`.
2. Key missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison method).
   Key is `not-needed` → confirm with the person before adding it.
3. Check the current official docs before writing code: <https://www.evlog.dev> (each page has a raw Markdown copy
   under `/raw/…md`) or Context7. evlog moves fast; the references record what was true on 2026-12-02.
4. **Pick the major.** Run `pnpm view evlog dist-tags`. Use `latest` (2.x when checked; evlog 3 was in beta, planned
   for January 2027, and needs Node 22+). The evlog CLI needs Node 22+ either way. Check the project's Node version.
5. Existing project: find current logging (`console.*`, other loggers, error-logging middleware) and error handling.
   Report what you find and ask before replacing anything.

## Steps

1. **Map the server code** to integrations. Each piece the project owns gets one:

   | Server code | Reference |
   |---|---|
   | `web: tanstack-start` (server functions, server routes) | [evlog-tanstack-start.md](references/evlog-tanstack-start.md) |
   | `web: nextjs` (route handlers, server actions, server components) | [evlog-nextjs.md](references/evlog-nextjs.md) |
   | `backend` has `hono` (`apps/server`) | [evlog-hono.md](references/evlog-hono.md) |
   | `api: orpc` | [evlog-orpc.md](references/evlog-orpc.md), plus the host's integration |
   | `api: trpc` | the host's integration; errors through tRPC's `errorFormatter` |
   | Plain Workers, Effect HTTP, scripts and jobs | [workers](references/evlog-workers.md), [effect](references/evlog-effect.md), [standalone](references/evlog-standalone.md) |
   | Convex functions, Expo app | none: no documented evlog integration. Errors still follow [errors.md](references/errors.md) (`ConvexError`). |

2. **Install and wire** per reference, in the app that runs the code: `pnpm add evlog` (catalog if more than one
   package uses it), then `pnpm exec evlog init --dry-run`, review, and run it with `--no-agents`. Delete any
   `.env.example` it writes. Do the manual steps it prints (root error handler, middleware registration).
3. **Errors module** ([errors.md](references/errors.md)): codes and catalogs, `isAppError`, `messageOf`, `statusOf`,
   one module per project. Then masking and transport for each entry point (Start: function middleware and
   serialization adapter in `src/start.ts`).
4. **Destination** ([drains.md](references/drains.md)) from `decisions.logging.drain`: declare its variables in
   `.env.schema`, run `pnpm env:generate`, ask the person for values, set the drain per environment in
   `evlog.config.ts`, batch in production.
5. **Context**: the auth middleware adds the user id to every event; follow [wide-events.md](references/wide-events.md)
   for what to log and never log. Redaction stays on in production.
6. **Agent rules**: from the repo root, run `pnpm exec evlog agents --no-skills --dry-run`, then without `--dry-run`.
   It writes its conventions into `AGENTS.md` between its own markers and leaves everything else untouched. Don't let
   it install skills (it would run `npx skills add` globally); the evlog skill (`pnpm dlx skills add
   https://www.evlog.dev`) goes on `stack-advisor`'s list of skills to approve.
7. **Optional, on request**: sampling, client logging, AI SDK logging (with `stack-ai`), audit logs.
8. **Remove what evlog replaces** (existing projects, after the person agrees): custom error-logging middleware,
   `console.error` in catch blocks, a second logger.

## Rules

- One wide event per request or job; add context with `log.set`, never with extra log lines or `console.*`.
- One app error type per project, recognised by `code`; every error people should read is one, everything else is
  masked to a generic message and logged in full.
- Branch on `code`, never on message text or `instanceof`.
- No secrets, tokens, cookies or full bodies in events or error fields; server-only details go in `internal`.
- Drain variables are declared in `.env.schema` and read through the env module.
- `evlog.config.ts` is the single place for drain, sampling, redaction and route filters.
- After upgrading evlog, rerun `pnpm exec evlog agents --no-skills` so the `AGENTS.md` block stays current.

## Check

| Command or action | Passing looks like |
|---|---|
| `pnpm check-types`, lint and format check, `pnpm build` | pass |
| app `dev`, load a page or call an endpoint | one event per request, with request id, user id and your fields |
| throw a plain `Error` from a server function / handler / procedure | browser gets the generic message; the event has the original error and stack |
| throw an app error with `data.fields` | browser gets `message`, `code`, `status` and the fields |
| `pnpm exec evlog doctor` | reports evlog installed and writing where expected |
| `pnpm exec evlog map` | the entry points you care about are covered |
| production build run locally | JSON output, redaction on, no secrets or auth headers |
| preview deployment (with a drain) | the request and the error arrive at the destination |

Fix failures before reporting done.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.logging: { lib: evlog, drain: <value> }`.
- Section `## Logging`: destination and why, cost with the date checked (from `stack-advisor`), sampling if any, where
  the errors module lives, when to revisit (volume, cost, evlog 3).
- A dated line under `## Changes`, e.g. `- YYYY-MM-DD: logging set up by stack-logging (evlog 2, drain axiom,
  errors in apps/web/src/lib/errors.ts).`
