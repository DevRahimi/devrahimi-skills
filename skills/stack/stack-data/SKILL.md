---
name: stack-data
description: Sets up and enforces how a web app reads and changes data - TanStack Query with TanStack Start server functions, oRPC or tRPC query utilities, or Convex (with or without its TanStack Query adapter) - plus TanStack Form for forms, and writes the project's docs/data-and-server.md rules. Use when wiring data fetching, adding a kind of record, a page, a loader, a server function, a query, a mutation, an optimistic update, pagination or infinite scroll, loading skeletons, cache invalidation, a form or form validation, or when data goes stale, loads twice, flashes a spinner, or errors take down a whole page.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Data fetching and forms

Sets up how the web app reads and changes data (TanStack Query, or Convex's reactive queries) and how forms submit
(TanStack Form), then writes the project's own rules into `docs/data-and-server.md` so every later change follows
them. It does not choose the backend or API layer (`stack-api`), the database (`stack-db`), auth (`stack-auth`), the
validation library (`stack-validation`) or the error type and logging (`stack-logging`); it uses what those decided.

| File | Use |
|---|---|
| [tanstack-query.md](references/tanstack-query.md) | Rules per data access path: Start server functions, oRPC/tRPC, Convex, Next.js |
| [tanstack-form.md](references/tanstack-form.md) | Forms: app form hook, schema validation, server errors into fields |
| [assets/data-and-server.md](assets/data-and-server.md) | Template for the project's `docs/data-and-server.md` |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.data-fetching`, `decisions.forms`, `decisions.web`,
   `decisions.backend`, `decisions.api`, `decisions.validation`, `decisions.logging`, `decisions.auth`, `layout`.
2. Key missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison method).
   Key is `not-needed` → confirm with the person before adding it.
3. Check the current official docs before writing code (Context7, or the URLs at the top of each reference). Query,
   Router and Start APIs change between minor releases: confirm the names this skill uses against the installed
   versions.
4. Existing project: read the current data code first. If it uses another approach, report it and ask; never migrate
   without being asked. If `docs/data-and-server.md` exists, it wins over this skill; propose changes to it instead.

## Steps

1. **Pick the path** (one per project) from the decisions:

   | `data-fetching` | `web` | `api` | Path in [tanstack-query.md](references/tanstack-query.md) |
   |---|---|---|---|
   | `tanstack-query` | `tanstack-start` | `none` | [Start server functions](references/tanstack-query.md#path-a-tanstack-start-server-functions) |
   | `tanstack-query` | any | `orpc` or `trpc` | [oRPC / tRPC](references/tanstack-query.md#path-b-orpc-or-trpc) |
   | `convex-tanstack-query` | `tanstack-start` | any | [Convex](references/tanstack-query.md#path-c-convex) |
   | `convex` | any | any | [Convex](references/tanstack-query.md#path-c-convex) (plain Convex hooks) |
   | `tanstack-query` | `nextjs` | `none` | [Next.js](references/tanstack-query.md#path-d-nextjs) |

2. **Install** in the web app (`layout.apps.web`) with `pnpm add`, latest stable: `@tanstack/react-query`, the
   router integration `@tanstack/react-router-ssr-query` (Start), `react-error-boundary` (query boundaries), plus the
   path's own packages from the reference. Shared with another workspace package → pnpm catalog (`"catalog:"`).
3. **One `QueryClient` per router**, created inside `getRouter()` (Start) and passed through router context, with
   `setupRouterSsrQueryIntegration`. Set the defaults once
   ([QueryClient setup](references/tanstack-query.md#queryclient-setup)): default `staleTime`, a retry function, no
   focus refetch for edit pages, and a `MutationCache` that reads `meta` (what a mutation makes stale, how its error
   is shown). Register the `meta` types on Query's `Register` interface.
4. **Router defaults**: `defaultPreloadStaleTime: 0` so Query decides freshness, `defaultPendingComponent`,
   `defaultErrorComponent`, `defaultNotFoundComponent`.
5. **Errors module**: the app's error type and `messageOf` come from `stack-logging`
   (its `references/errors.md`). If it isn't set up yet, set it up with that skill first; every
   rule here assumes it.
6. **Forms** (`forms: tanstack-form`): follow [tanstack-form.md](references/tanstack-form.md). One app form hook,
   built once, used by every form.
7. **Write `docs/data-and-server.md`** from [the template](assets/data-and-server.md): real paths from `layout`, only
   the chosen path's rules, the project's `staleTime` and retry values. Drop rules that don't apply rather than
   leaving them generic.
8. **Point `AGENTS.md` at it.** Under "Read before changing", add one line:
   `` `docs/data-and-server.md`: read before changing <paths> `` with the real globs (routes, server functions, query
   and mutation files, forms). Append; never rewrite sections written by other tools.
9. **First kind of record** (when the project has one): follow the "new kind of record" checklist in the reference so
   the pattern exists in code for later changes to copy.

## Rules

- `docs/data-and-server.md` is the project's rulebook. Follow it; when a rule doesn't fit, change the document in the
  same commit and say why.
- One data-fetching approach per project. No `fetch` in `useEffect`, no second cache, no SWR next to Query.
- Server code owns access control: every read and change checks the signed-in user on the server. A query key or a
  hidden button is never a permission check.
- Query keys and query functions live only in the per-kind query module; components use its options, never inline
  keys.
- Only what the person must see goes to the browser: unexpected server errors are masked (`stack-logging`).
- Forms submit through the kind's mutation hook (`mutateAsync`), never by calling the server directly.

## Check

| Command or action | Passing looks like |
|---|---|
| `pnpm check-types` | no errors (keys, options and meta types line up) |
| lint and format check (`pnpm check` or the project's script) | clean |
| `pnpm build` | builds |
| web app `dev`, open a page with data, view source | main data is in the HTML, not a skeleton |
| same page, network tab after load | no second request for data that came with the page |
| change a record | screen updates without reload; only the declared queries refetch |
| make the server throw an unexpected error in dev | the page shows the generic message; full error in the server log |
| stop the network, retry a failed section | only that section shows the error; retry recovers it |

Fix failures before reporting done.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.data-fetching` and `decisions.forms` with the values used.
- A short section per decision that was discussed (why, what else was considered, when to revisit).
- A dated line under `## Changes`, e.g. `- YYYY-MM-DD: data fetching set up by stack-data (tanstack-query, Start
  server functions); docs/data-and-server.md written.`
