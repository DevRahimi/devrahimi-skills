---
name: stack-api
description: Decides and wires the server layer from docs/stack.md - the built-in backend first (TanStack Start server functions and server routes, Next.js route handlers and server actions, Convex functions), then a typed RPC layer (oRPC or tRPC) or a separate Hono server only when a concrete reason applies - including middleware, typed clients for web and Expo, OpenAPI, and webhooks. Use when adding server functions or API routes, deciding whether a project needs oRPC, tRPC or Hono, exposing a public or OpenAPI API, sharing an API between web and mobile, setting up a separate API server, or receiving webhooks.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Backend and API layer

Decides how client code reaches server code, and wires it: the framework's built-in server code by default, an RPC
layer or a separate Hono server only when there is a reason. Data access comes from `stack-db`, sessions from
`stack-auth`, input schemas from `stack-validation`, query and cache rules from `stack-data` (which also writes
`docs/data-and-server.md`), errors and request logging from `stack-logging`, hosting from `stack-deploy`.

| Reference | Use when |
|---|---|
| [framework-routes.md](references/framework-routes.md) | `backend` has `framework-routes` (TanStack Start or Next.js) |
| [orpc.md](references/orpc.md) | `api: orpc` |
| [trpc.md](references/trpc.md) | `api: trpc` |
| [hono.md](references/hono.md) | `backend` has `hono` |
| [convex-http.md](references/convex-http.md) | `backend` has `convex` and something outside calls in (webhooks, a public endpoint) |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.backend`, `decisions.api`, `decisions.web`,
   `decisions.native`, `decisions.database`, `decisions.auth`, `decisions.validation`, `decisions.logging`,
   `decisions.hosting`, `layout` (`apps.server`, `packages.api`).
2. `backend` or `api` missing or listed in `deferred` → answer the three questions below with the person (the
   `stack-advisor` comparison method), then record. A key that is `not-needed` → confirm before adding it.
3. Check the current official docs for each chosen piece (Context7, or the URLs in the reference). Server function,
   middleware and RPC APIs have changed within the last year.

## The three questions

Ask them in order. **The default answer to each is no.** Name the reasons that apply; if none do, say so and stay with
the built-in backend.

1. **Is the built-in backend enough?** Convex functions, TanStack Start server functions and server routes, or
   Next.js route handlers and server actions. Usually yes for a web app talking to its own server.
2. **Is a typed RPC layer needed (`orpc` or `trpc`)?** It doesn't need a separate server: both run inside a Start or
   Next.js route. Reasons:
   - an Expo app needs a typed client for a non-Convex backend (server functions aren't callable from native);
   - a public API with an OpenAPI spec (points to `orpc`, which generates it);
   - several frontends share one API.

   | | oRPC | tRPC |
   |---|---|---|
   | OpenAPI | built in (`@orpc/openapi`) | official package in alpha on 2026-12-02 |
   | Validators | any Standard Schema | any Standard Schema |
   | TanStack Query | `@orpc/tanstack-query` | `@trpc/tanstack-react-query` |
   | Lean | public API, contract-first | team already knows tRPC |
3. **Is a separate Hono server needed (`hono` in `backend`, `apps/server`)?** Reasons:
   - it must be deployed or scaled separately from the web app;
   - long-running work or websockets the framework's runtime doesn't suit;
   - webhooks or a public API kept apart from the web app.

On Convex, Convex functions are the backend; HTTP actions cover webhooks. An RPC layer or Hono on top of Convex needs
one of the reasons above that Convex can't meet.

Valid results: `backend: [framework-routes]`, `[convex]`, `[framework-routes, hono]`, `[convex, framework-routes]`
(Start routes alongside Convex, e.g. for auth handlers); `api: none | orpc | trpc`.

## Steps

1. Agree the answers and record them (see Record) before writing code.
2. Wire the built-in backend from [framework-routes.md](references/framework-routes.md): a server-function pattern,
   auth middleware from `stack-auth`, and one example function for the main kind of record.
3. If `api` is `orpc` or `trpc`: create `packages/api` (routers, procedures, context) and mount it from the chosen
   host (Start or Next.js route, or Hono) per the reference. Add the typed clients for web (and native).
4. If `backend` has `hono`: create `apps/server` per [hono.md](references/hono.md); CORS for the web origin; mount
   auth and the RPC handler if any.
5. Webhooks: a dedicated route per sender (framework route, Hono route or Convex HTTP action), signature verified
   before anything else.
6. Logging: where `decisions.logging.lib` is `evlog`, add evlog's integration for each server entry (TanStack Start,
   Next.js, Hono, oRPC) as `stack-logging` describes.

## Rules

- **Thin entry points.** Server functions, route handlers and procedures validate input, check the session, call a
  data-access function (`stack-db`) and shape the result. No queries inline.
- **Every input validated with bounds** (`stack-validation`): strings, numbers and lists all have limits.
- **Identity from the session only** (`stack-auth`); owner scoping in data access; not yours = not found.
- **Reads vs writes.** Reads are `GET` (cacheable, no side effects); changes are `POST` (or the RPC's mutation) and
  return the updated record.
- **One error type.** Throw the project's `AppError` (recognised by `code`) for anything the caller should see;
  unexpected errors are logged and reach the client as a generic failure, never with stack traces or SQL.
- **One way per client.** The web app doesn't call the same thing through both server functions and RPC. If `api`
  is set, web and native both use the RPC client.
- **Public endpoints** (OpenAPI, webhooks) are versioned or documented, rate-limited where abuse is possible, and
  never rely on cookies alone for non-browser callers.
- **No new layer silently.** Adding oRPC, tRPC or Hono later goes back through the three questions with the person.

## Check

| Check | Passing looks like |
|---|---|
| `pnpm check-types`, `pnpm build` | pass; client types come from the server definitions (no hand-written duplicates) |
| Each app's `dev`; call the example function from a page | data loads; invalid input returns a validation error with the field |
| Call a protected function signed out | unauthenticated `AppError` |
| RPC/Hono: `curl` the endpoint | expected status and JSON; CORS headers only for listed origins |
| OpenAPI (if any) | spec generated and valid; lists the public procedures only |
| Webhook (if any) | request with a bad signature is rejected with 400/401 |

Fix failures before reporting done.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.backend` (list), `decisions.api`, `layout.apps.server` when Hono, `layout.packages.api` when
  `orpc`/`trpc`; `decisions.hosting.server` is set with `stack-deploy` when Hono is added.
- Section `## Backend and API`: which of the three questions got a yes and the reason, or "built-in backend; no
  reason for more", and when to revisit (e.g. "add oRPC when the Expo app starts").
- A dated line under `## Changes`, e.g. `- 2026-12-02: backend set up by stack-api (framework-routes, api none).`
