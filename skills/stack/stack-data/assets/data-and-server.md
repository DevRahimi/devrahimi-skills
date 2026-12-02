<!--
Template for the project's docs/data-and-server.md, filled in by the stack-data skill.
- Replace every <placeholder> with the project's real names and paths (from `layout` in docs/stack.md).
- Keep only the sections for the project's data path; delete the rest, and delete this comment.
- Keep it short: rules, not explanations. Link to library docs instead of copying them.
-->

# Data and server

Every change to data, routes, server functions or loading states follows this. Where a rule does not fit, change this
document in the same commit, saying why.

Path: <Start server functions | oRPC | tRPC | Convex + TanStack Query | Convex | Next.js route handlers>.
Libraries: <@tanstack/react-query, @tanstack/react-router-ssr-query, @tanstack/react-form, …>.

## Where code goes

| What | Path |
|---|---|
| Data access (server-only) | `<apps/web/src/server/<kind>.server.ts>` |
| Server functions / procedures | `<apps/web/src/server/<kind>.functions.ts>` |
| Input schemas | `<apps/web/src/server/<kind>.schemas.ts>` |
| Query keys, options, cache helpers | `<apps/web/src/lib/queries/<kind>.ts>` |
| Mutation hooks | `<apps/web/src/hooks/use-<kind>-mutations.ts>` |
| Errors (type, codes, `messageOf`) | `<apps/web/src/lib/errors.ts>` |
| Query boundary | `<apps/web/src/components/query-boundary.tsx>` |
| Form hook and fields | `<apps/web/src/components/form/>` |
| Router and QueryClient | `<apps/web/src/router.tsx>` |
| Global middleware | `<apps/web/src/start.ts>` |

## Defaults

- `staleTime`: <30 s>. Exceptions are set in the query's options with a comment.
- Retry: never on the server, never for 4xx / not-found / signed-out, at most <2> retries otherwise.
- Records copied into editable state: no refetch on focus or reconnect.
- Mutation errors: toast by default; `meta: { errors: 'inline' }` for forms. Never both.
- What a mutation makes stale: `meta.invalidates`.

## Server

- Reads use `GET`, changes use `POST`.
- Every function touching private data has the auth middleware and scopes by the session user. Never trust an id from
  the browser for access.
- Every input has a validator with bounds (lengths, ranges, sizes, enums).
- Missing and not-yours both answer not-found.
- Changes return the updated record (or the id for deletes).
- Query functions pass `signal` through.
- Function files stay thin: validate, check, call the `.server.ts` module, return.
- Unexpected errors are logged and masked; errors meant for people use the app error type and carry a `code`.

## Queries and loaders

- Keys come from `<kind>Keys` (broadest first). Components and loaders use only the query module's options.
- Loaders: main data `await queryClient.query({ ...opts, staleTime: 'static' })`; editable records `staleTime: 0`;
  side data `void queryClient.query(opts).catch(noop)`; parallel reads with `Promise.all`.
- Loaders return only what `head` needs. Data-changing search params go in `loaderDeps` and the key.
- No router-level caching on top of Query.

## Components

- Main data: `useSuspenseQuery`. Side sections: `useQuery` with pending, error + retry, empty states.
- Each independent section sits in the query boundary.
- Query data is never copied into state, except as an edit form's initial value (component keyed by id + version).

## Mutations

- One `use-<kind>-mutations.ts` per kind; on success the answer goes into the cache through the kind's helpers.
- Optimistic updates only for small, likely edits: cancel, snapshot, patch, restore on error, write the answer.
- Work that must survive unmount lives in the `useMutation` options, not `mutate` callbacks.
- Ordered changes share a `scope.id`.
- Forms: `await mutateAsync` in `try`/`catch`; server field errors go onto fields.

## Lists and loading

- Infinite queries with cursor pagination; server order has an `id` tiebreaker; search and filters run on the server.
- Skeletons for known shapes, spinners only for running actions, a pending component per data route.

## Checklists

New kind of record: schemas → `.server.ts` → functions → error codes → query module → mutation hook → update this doc
if anything differs.

New page: loader (await main, stream the rest, `loaderDeps`) → `head` → pending / error / not-found components →
suspense hook + query boundaries → check view source and the network tab.

## Exceptions

<Each deliberate exception: what, where, why. Empty at first.>
