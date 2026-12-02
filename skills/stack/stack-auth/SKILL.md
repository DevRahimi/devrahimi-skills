---
name: stack-auth
description: Sets up sign-in and sessions for the auth provider decided in docs/stack.md - Better Auth (in packages/auth with Drizzle, or inside Convex), Clerk, or Supabase Auth - for TanStack Start, Next.js, Convex and Expo, then protects server functions and routes with the session's user id. Use when adding authentication, login, sign-up, sessions or OAuth providers, protecting routes, pages or server functions, connecting auth to Convex or Expo, generating auth tables, or fixing redirect and session bugs.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Auth

Sets up who the user is: the provider, its tables or hosted service, the sign-in flow, and session access on the
server and in clients, then the guards that every protected route and server function uses. Database setup comes from
`stack-db`, env wiring from `stack-env`, the error type from `stack-logging`, sign-in form UI from the UI skills, and
host settings (callback URLs per environment) from `stack-deploy`.

| Reference | Use when |
|---|---|
| [better-auth.md](references/better-auth.md) | `auth: better-auth` (Drizzle or Convex) |
| [clerk.md](references/clerk.md) | `auth: clerk` |
| [supabase-auth.md](references/supabase-auth.md) | `auth: supabase-auth` |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.auth`, `decisions.web`, `decisions.backend`,
   `decisions.database`, `decisions.orm`, `decisions.native`, `decisions.api`, `decisions.logging`, `layout`.
2. `auth` missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison method).
   `auth: not-needed` → confirm with the person before adding it.
3. Check the current official docs for the chosen provider and each framework it touches (Context7, or the URLs in
   the reference). Package names, handler APIs and the Next.js `middleware.ts` → `proxy.ts` rename have all moved
   recently.
4. Ask which sign-in methods are needed (email and password, magic link, which OAuth providers) and whether
   organisations or teams are in scope. Only set up what is asked for.

## Steps

1. **Follow the provider's reference** for where config lives:
   - Better Auth with Drizzle → `packages/auth` (server config) plus auth tables in `packages/db`.
   - Better Auth with Convex → `packages/backend/convex` (Convex component); no `packages/auth`.
   - Clerk, Supabase Auth → no `packages/auth`; each app wires the provider's SDK.
2. **Env.** Declare secrets (auth secret, provider client secrets, secret keys) as sensitive items in the reading
   package's `.env.schema`, and publishable keys as public items, as `stack-env` describes. Ask the person for real
   values; never invent them.
3. **Request handler.** Mount the provider's handler or middleware in the web app (TanStack Start server route or
   `src/start.ts` middleware, Next.js route handler or `proxy.ts`), from the reference.
4. **Session on the server.** One helper per app that returns the signed-in user or null from the request (cookies or
   token). Everything server-side gets the user from it.
5. **Guards.**
   - Server functions and API routes: an auth middleware that loads the session, throws an unauthenticated `AppError`
     when there is none, and passes `userId` in context. Every protected function uses it.
   - Pages: a guard on the protected layout route (TanStack Start `beforeLoad` calling a server function; Next.js
     server component check) that redirects to sign-in with a `redirect` back to the requested path.
   - Convex: `ctx.auth.getUserIdentity()` in every public function on owned data (`stack-db`'s `convex.md`).
   - RPC layer (`orpc`/`trpc`): the session goes into the RPC context; a protected procedure base (`stack-api`).
6. **Client session.** The provider's hook or client for showing signed-in state; never the basis for access
   decisions.
7. **Sign-in and sign-out flow.** Sign-in page (provider UI or the project's form), redirect after sign-in to the
   `redirect` value only if it is a same-site relative path, sign-out clears the session and the query cache.
8. **Native** (`native: expo`): the provider's Expo integration from the reference, with tokens in secure storage.
9. **Local test user.** Seed or document how to sign in locally (`stack-db` seed).

## Rules

- **The user id always comes from the session** on the server, never from input, URL params or a header the browser
  sets.
- **Protect at the server.** Proxy/middleware and route guards improve UX only; each server function, route handler,
  server action and Convex function checks the session itself. Next.js server actions are public POST endpoints.
- **Authorise, then act.** After authentication, check the record belongs to the user (owner filter in the query,
  see `stack-db`). Not yours = not found.
- **Redirects are safe.** Only follow relative, same-site `redirect` values; otherwise go to the default page.
- **Secrets in `.env.schema`,** sensitive, server-only. Publishable keys are the only auth values marked public.
- **Cookies:** keep the provider's defaults (httpOnly, secure in production, SameSite). Don't copy session tokens into
  local storage on the web.
- **Trusted origins and callback URLs** list every environment (local, preview, production) and the native app
  scheme; nothing broader than needed.
- Auth errors use the project's `AppError` codes (`unauthenticated`, `forbidden`) so clients recognise them by `code`.

## Check

| Check | Passing looks like |
|---|---|
| `pnpm check-types` and `pnpm build` | pass |
| Sign up, sign out, sign in locally | works; session survives a reload |
| Call a protected server function signed out (or `curl` the route) | unauthenticated error, no data |
| Open a protected page signed out | redirect to sign-in, then back after signing in |
| Request another user's record by id | not found |
| Expo (if in scope) | sign in on a simulator or device; session survives an app restart |

Fix failures before reporting done.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.auth`; `layout.packages.auth` when Better Auth runs in `packages/auth`.
- Section `## Auth: <provider>`: why, what else was considered, sign-in methods enabled, cost with the date checked
  (Clerk's per-user pricing), when to revisit.
- A dated line under `## Changes`, e.g. `- 2026-12-02: auth set up by stack-auth (better-auth, email + GitHub).`
