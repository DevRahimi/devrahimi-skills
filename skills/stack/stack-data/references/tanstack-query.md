# TanStack Query: rules per data access path

General rules first, then one section per path. Written from the TanStack Query, Router and Start docs and common
practice. API names were checked on 2026-12-02 against `@tanstack/react-query` 5.108, `@tanstack/react-start` 1.170
and `@tanstack/react-router-ssr-query` 1.167; check them again against the installed versions before writing code.

Docs: <https://tanstack.com/query/latest> · <https://tanstack.com/start/latest/docs/framework/react/guide/tanstack-query>
· <https://tanstack.com/router/latest/docs/integrations/query>

Contents

- [Names used here](#names-used-here)
- [QueryClient setup](#queryclient-setup)
- [Path A: TanStack Start server functions](#path-a-tanstack-start-server-functions)
  - [Flow](#flow) · [Where code goes](#where-code-goes) · [Server functions](#server-functions) ·
    [Errors](#errors) · [Queries](#queries) · [Loaders](#loaders) · [Components](#components) ·
    [Mutations](#mutations) · [Paginated lists](#paginated-lists) · [Loading UI](#loading-ui) ·
    [Checklists](#checklists) · [Never](#never)
- [Path B: oRPC or tRPC](#path-b-orpc-or-trpc)
- [Path C: Convex](#path-c-convex)
- [Path D: Next.js](#path-d-nextjs)

## Names used here

`<kind>` is a kind of record (singular, kebab-case in file names), `<Kind>` the same in PascalCase. Paths are relative
to the web app (`layout.apps.web`). Replace both with real names in the project; never create files literally named
`<kind>`.

## QueryClient setup

One `QueryClient` per router, created inside `getRouter()`. A module-level client would share one person's cached
data with another person's server render.

```ts
// src/router.tsx (sketch)
export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000, // project default; exceptions explained where they're set
        retry: shouldRetry,
      },
    },
    mutationCache: new MutationCache({ onSuccess, onError }), // reads mutation meta, below
  })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0, // let Query decide freshness
  })
  setupRouterSsrQueryIntegration({ router, queryClient })
  return router
}
```

- Root route: `createRootRouteWithContext<{ queryClient: QueryClient }>()`. Don't add a second `QueryClientProvider`;
  the integration provides it (`wrapQueryClient: false` only if the app already owns the provider).
- **`staleTime`**: one default, set here. Pick it per project (30 s is a common start). A query that needs another
  value sets it in its options with a one-line comment saying why.
- **Retry**: a function, not a number. Never retry errors the person or the request caused, never on the server:

  ```ts
  function shouldRetry(failureCount: number, error: unknown) {
    if (isServer) return false                      // from @tanstack/react-query
    if (isNotFound(error) || isRedirect(error)) return false // from @tanstack/react-router
    const status = statusOf(error)                  // from the errors module (stack-logging)
    if (status !== undefined && status < 500) return false   // 4xx: invalid, signed out, forbidden, not found
    return failureCount < 2
  }
  ```

  Query already uses `retry: 0` on the server and `queryClient.query()` doesn't retry unless told to; the `isServer`
  line keeps that true if defaults change.
- **Focus and reconnect refetch**: leave on for read-only data. Turn off (`refetchOnWindowFocus: false`,
  `refetchOnReconnect: false`) in the options of any record that is copied into editable state, so a refetch never
  fights unsaved edits.
- **Mutation meta**, typed once and read by the `MutationCache`:

  ```ts
  declare module '@tanstack/react-query' {
    interface Register {
      mutationMeta: {
        invalidates?: ReadonlyArray<QueryKey> // keys this change makes stale
        errors?: 'toast' | 'inline'           // default 'toast'
        errorFallback?: string                // toast text when the error has no message for people
      }
    }
  }
  ```

  - `onSuccess(data, variables, onMutateResult, mutation, context)`: if `mutation.meta?.invalidates`, call
    `context.client.invalidateQueries({ queryKey })` for each and return the promise, so the mutation stays pending
    until the screen is fresh.
  - `onError(error, variables, onMutateResult, mutation)`: unless `mutation.meta?.errors === 'inline'`, show one toast
    with `messageOf(error, mutation.meta?.errorFallback ?? 'Something went wrong')`.
- **Sign-out or account switch**: `queryClient.cancelQueries()`, `queryClient.removeQueries()` for private data,
  then `router.invalidate()`.

## Path A: TanStack Start server functions

### Flow

1. A **server function** reads or changes data on the server.
2. A **query options** factory pairs a key with that function.
3. The route **loader** fills the cache with those options.
4. The page **reads** the same options with a suspense hook.
5. A **mutation** calls a server function and writes the server's answer back into the cache.

### Where code goes

| What | Path | Holds |
|---|---|---|
| Data access | `src/server/<kind>.server.ts` | Database calls for one kind, already scoped to a user id passed in. Server-only: the `.server.ts` suffix makes Start's import protection deny it in client code. |
| Server functions | `src/server/<kind>.functions.ts` | `createServerFn` wrappers: method, middleware, validator, call into `<kind>.server.ts`. Safe to import anywhere. |
| Input schemas | `src/server/<kind>.schemas.ts` | Validation schemas shared by server functions and forms (client-safe). |
| Queries | `src/lib/queries/<kind>.ts` | `<kind>Keys`, `<kind>Query` / `<kind>ListQuery` options, cache helpers (`set<Kind>InCache`, `remove<Kind>FromCache`). |
| Mutations | `src/hooks/use-<kind>-mutations.ts` | `use<Kind>Mutations()` returning one `useMutation` per change. |
| Errors | `src/lib/errors.ts` | The app's error type, codes, `messageOf`, `statusOf` (`stack-logging`). |
| Auth middleware | `src/server/middleware/auth.ts` | Function middleware that puts the session user in context (`stack-auth`). |
| Global middleware | `src/start.ts` | `createStart` with CSRF, error masking and the error serialization adapter. |

When `layout.packages.db` exists, `<kind>.server.ts` imports the database client from that package. Keep the names
consistent across kinds; the checklist below creates all of them for each new kind.

### Server functions

- **Method**: `GET` for reads, `POST` for anything that changes data.
- **Who**: attach the auth middleware (`.middleware([authMiddleware])`) to every function that touches private data,
  and scope every query by `context.user.id`. Never accept a user id, owner id or tenant id from the browser. Route
  `beforeLoad` checks are UX, not the data boundary.
- **Input**: `.validator(schema)` on every function that takes input, with bounds on everything: string max lengths,
  number ranges, array max sizes, page size limits, enums for sort fields. (Older 1.x releases named it
  `.inputValidator`; use what the installed version exports.)
- **Missing or not yours**: throw `notFound()` (from `@tanstack/react-router`) both when the record doesn't exist and
  when it belongs to someone else, so ids can't be probed.
- **Changes return the updated record** (or the id for deletes), so the client can write it into the cache without
  a refetch.
- **Abort signal**: query functions receive `signal`; pass it on: `get<Kind>({ data: { id }, signal })`. Long
  server work can watch `getRequest().signal`.
- **Thin**: the handler validates, checks, calls `<kind>.server.ts`, returns. No database code in the function file.
- **Cache headers**: responses that depend on the session are `private` (or `no-store`), never `public`.
- **CSRF**: once `src/start.ts` exists, add `createCsrfMiddleware()` to `requestMiddleware` yourself; Start only adds
  it automatically when there is no `src/start.ts`.

```ts
// src/server/<kind>.functions.ts (sketch)
export const update<Kind> = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(update<Kind>Schema)
  .handler(async ({ data, context }) => {
    const record = await update<Kind>ForUser(context.user.id, data) // <kind>.server.ts
    if (!record) throw notFound()
    return record
  })
```

### Errors

- Unexpected server errors never reach the browser. A global function middleware in `src/start.ts` logs every thrown
  error and replaces anything that isn't the app's error type (or `notFound` / `redirect`) with a generic one. The
  sketch and the evlog wiring are in the `stack-logging` skill (`references/evlog-tanstack-start.md`).
- One error type for messages meant for people, recognised by `code`, carried across the server-function boundary by
  a serialization adapter (`stack-logging` skill, `references/errors.md`).
- UI shows `messageOf(error, fallback)`: the error's own message when it is meant for people, otherwise the fallback.
- Branch on `code` (e.g. `'<kind>.TITLE_TAKEN'`), never on message text or `instanceof`.

### Queries

- **Key factory per kind**, broadest first, so one prefix invalidates everything under it:

  ```ts
  export const <kind>Keys = {
    all: ['<kind>'] as const,
    lists: () => [...<kind>Keys.all, 'list'] as const,
    list: (filters: <Kind>ListFilters) => [...<kind>Keys.lists(), filters] as const,
    details: () => [...<kind>Keys.all, 'detail'] as const,
    detail: (id: string) => [...<kind>Keys.details(), id] as const,
  }

  export const <kind>Query = (id: string) =>
    queryOptions({
      queryKey: <kind>Keys.detail(id),
      queryFn: ({ signal }) => get<Kind>({ data: { id }, signal }),
    })
  ```

- Only `queryOptions` / `infiniteQueryOptions` factories from the query module. Components and loaders never write
  a key or a `queryFn` inline.
- Everything that changes the result is in the key (ids, filters, search, page size). No secrets in keys.
- Write to the cache only through the factory's keys (`setQueryData(<kind>Keys.detail(id), …)`), ideally through the
  per-kind cache helpers, so list and detail stay in step.
- `staleTime` comes from the default; a query that overrides it says why in a comment.
- Records copied into editable state: `refetchOnWindowFocus: false`, `refetchOnReconnect: false` in their options.

### Loaders

Recent Query v5 releases (5.102 and later) replace `ensureQueryData`, `fetchQuery` and `prefetchQuery` with
`queryClient.query()` and `queryClient.infiniteQuery()`; the old methods are deprecated and go away in v6 (checked
2026-12-02). On an older 5.x, use the old name in the last column.

| Need | Call | Older name |
|---|---|---|
| Main data; cached data is fine | `await context.queryClient.query({ ...<kind>Query(id), staleTime: 'static' })` | `ensureQueryData` |
| Main data; show cache now, refresh if stale | the same call; the page's suspense hook refetches stale data on mount | `ensureQueryData` + `revalidateIfStale` |
| Record copied into editable state (must be current) | `await context.queryClient.query({ ...<kind>Query(id), staleTime: 0 })` | `fetchQuery` |
| Data wanted later, or a side section | `void context.queryClient.query(<kind>ListQuery(f)).catch(noop)` (not awaited; streams in) | `prefetchQuery` |
| Several independent reads | `await Promise.all([...])` of the calls above | |
| Paginated list | `context.queryClient.infiniteQuery(...)` with the same choices | `ensureInfiniteQueryData` / `prefetchInfiniteQuery` |

- Await only what decides the page: main content, title, whether it exists, redirects. Everything else streams.
- Return only what `head` needs (a title, a description), never the whole record; components read the cache.
- Search params that change data: validate them (`validateSearch`), list them in `loaderDeps`, and put them in the
  query key.
- Don't add router-level caching on top of Query (`staleTime`, `gcTime` on routes or `defaultStaleTime`); Query
  owns freshness. Keep `defaultPreloadStaleTime: 0`.

```ts
export const Route = createFileRoute('/<kind>s/$id')({
  loader: async ({ context, params }) => {
    const record = await context.queryClient.query({ ...<kind>Query(params.id), staleTime: 'static' })
    return { title: record.title }
  },
  head: ({ loaderData }) => ({ meta: [{ title: loaderData?.title }] }),
  component: <Kind>Page,
})
```

### Components

- A page's main data: `useSuspenseQuery(<kind>Query(id))`. The loader already filled it; no loading branch needed.
- Side sections (not needed for the first paint): `useQuery(...)` with every state handled: pending (skeleton),
  error (message + retry button), empty, and `enabled` when it depends on something else. `useQuery` doesn't run
  during the server render.
- Wrap each independent section in a **query boundary**: `Suspense` + `QueryErrorResetBoundary` + `ErrorBoundary`
  (`react-error-boundary`), with a retry that calls `reset`. One failing section must not take down the page. Build
  the boundary once as a component (`src/components/query-boundary.tsx`) and reuse it.
- Never copy query data into `useState`, except as the initial value of something being edited. Then give the edit
  component a `key` (the record's id plus its version or `updatedAt`) so it resets when the record changes.
- Route `errorComponent`s that render after a query error call the query reset (`useQueryErrorResetBoundary`) and
  `router.invalidate()` on retry.

### Mutations

- One hook file per kind: `use-<kind>-mutations.ts` exports `use<Kind>Mutations()` with `create`, `update`,
  `remove`, each a `useMutation`.
- **On success, write the answer into the cache** with the per-kind helpers (`set<Kind>InCache(queryClient, record)`
  updates the detail and patches it into every cached list; `remove<Kind>FromCache` drops it).
- **Declare what else goes stale** in `meta.invalidates` (e.g. `[<kind>Keys.lists()]` when order or counts change,
  other kinds' keys when they show this one). The `MutationCache` invalidates them.
- **Failure shown once**: a toast through `meta` (the default) or inline (`meta: { errors: 'inline' }`, used by
  forms). Never both.
- **Optimistic updates** only for small edits that almost always succeed (toggles, renames, reordering):
  1. `onMutate`: `await queryClient.cancelQueries({ queryKey })`, snapshot with `getQueryData`, patch with
     `setQueryData`, return the snapshot.
  2. `onError`: restore the snapshot.
  3. `onSuccess`: write the server's answer.
  Creates with server-made ids, deletes with side effects, and anything with money or permissions wait for the server.
- Work that must happen even if the component unmounts (cache writes, navigation decisions) goes in the
  `useMutation` options or `mutationFn`, not in `mutate(vars, { onSuccess })` callbacks, which are skipped after
  unmount.
- Changes that must run in order (reordering, counters, autosave of one record) share a `scope: { id }`, e.g.
  `` `<kind>-${id}` ``.
- Forms call `await mutation.mutateAsync(values)` inside `try`/`catch`, with `meta: { errors: 'inline' }`
  ([tanstack-form.md](tanstack-form.md)).
- Call server functions directly in `mutationFn`; the router integration handles a `redirect()` thrown from a query
  or mutation.

```ts
// src/hooks/use-<kind>-mutations.ts (sketch)
export function use<Kind>Mutations() {
  const queryClient = useQueryClient()
  const update = useMutation({
    mutationFn: (input: Update<Kind>Input) => update<Kind>({ data: input }),
    onSuccess: (record) => set<Kind>InCache(queryClient, record),
    meta: { invalidates: [<kind>Keys.lists()], errorFallback: 'Could not save' },
  })
  // create, remove …
  return { update }
}
```

### Paginated lists

- Infinite queries (`infiniteQueryOptions` with `initialPageParam` and `getNextPageParam`) with cursor pagination.
- Stable server ordering: sort by the chosen field and then by `id` as a tiebreaker; the cursor carries both. Offset
  pagination skips or repeats rows when records change between pages.
- Search, filter and sort run on the server, with bounded input (search length, page size max, sort enum). The
  filters go in the key.
- New records after a create: write into the first page or invalidate the list; don't refetch every page by hand.

### Loading UI

- Skeletons for content whose shape is known (lists, cards, detail pages). Match the real layout so nothing jumps.
- Spinners (or a pending state on the button) only for an action that is running.
- Each route that loads data has a `pendingComponent` (or relies on `defaultPendingComponent`), shaped like the page.
- Background refetches don't replace content with a skeleton; show at most a subtle indicator.

### Checklists

**New kind of record**

1. `src/server/<kind>.schemas.ts`: input schemas with bounds.
2. `src/server/<kind>.server.ts`: data access scoped by user id.
3. `src/server/<kind>.functions.ts`: `GET` reads, `POST` changes, auth middleware, validators, `notFound()`, changes
   return the record.
4. Error codes for the kind in the errors module, if it has errors meant for people.
5. `src/lib/queries/<kind>.ts`: `<kind>Keys`, query options, cache helpers.
6. `src/hooks/use-<kind>-mutations.ts`: one hook, cache writes on success, `meta.invalidates`.
7. Update `docs/data-and-server.md` if anything differs from the usual pattern.

**New page**

1. Route file with a loader that awaits main data and streams the rest; `loaderDeps` for data-changing search params.
2. `head` from the loader's small return value.
3. `pendingComponent` shaped like the page; `errorComponent` when the default doesn't fit; `notFoundComponent` for
   records that may be missing.
4. Main data with `useSuspenseQuery`; side sections in query boundaries.
5. Check: view source shows the main data; no duplicate request after load.

### Never

- `fetch` or a server function in `useEffect` to load data.
- Inline query keys or `queryFn`s in components.
- A `QueryClient` at module scope, or a second `QueryClientProvider`.
- A user, owner or tenant id taken from the browser for access decisions.
- A server function without a validator when it takes input, or a validator without bounds.
- Retrying 4xx errors, not-found or signed-out.
- Copying query data into `useState` outside an edit form's initial value.
- Showing the raw message of an unexpected error to people.
- The same failure shown as a toast and inline.
- `invalidateQueries()` with no key "to be safe".

## Path B: oRPC or tRPC

The API layer (`stack-api`) defines procedures with their own input validation, middleware and context. Their
TanStack Query utilities generate the keys and options, so the key factories above are replaced by theirs.

| | oRPC | tRPC |
|---|---|---|
| Package | `@orpc/tanstack-query` | `@trpc/tanstack-react-query` |
| Setup | `createTanstackQueryUtils(client)` | `createTRPCContext()` → `useTRPC()`; `createTRPCOptionsProxy` on the server |
| Query options | `orpc.<kind>.get.queryOptions({ input })` | `trpc.<kind>.get.queryOptions(input)` |
| Infinite | `.infiniteOptions({ input: (cursor) => …, initialPageParam, getNextPageParam })` | `.infiniteQueryOptions(input, opts)` |
| Mutation | `.mutationOptions()` | `.mutationOptions()` |
| Keys for invalidation | `orpc.<kind>.key()` (partial), `.queryKey(...)` (exact) | `trpc.<kind>.pathKey()`, `.queryKey(input)`, `.queryFilter(...)` |

Checked 2026-12-02. oRPC's docs site shows its 2.x beta while npm `latest` is 1.x; read the docs for the installed
major.

Still applies: QueryClient setup, loaders (pass the generated options to `queryClient.query`), components, mutations
(cache helpers take the generated keys; `meta.invalidates` holds generated keys), paginated lists, loading UI, the
"never" list. The procedure rules match the server-function rules: reads vs changes, session user only, bounded input,
not-found for missing or not-yours, changes return the record, errors masked (evlog's oRPC integration in
`stack-logging`). Keep query options in `src/lib/queries/<kind>.ts` as thin re-exports when several places use them,
so components still import from one module.

## Path C: Convex

Convex queries are live subscriptions: the server pushes new results when data changes. Most cache bookkeeping goes
away.

`convex-tanstack-query` (Start): packages `convex`, `@convex-dev/react-query`, `@tanstack/react-query`,
`@tanstack/react-router-ssr-query`. In `getRouter()` (checked 2026-12-02 against Convex's TanStack Start quickstart):

1. `const convexQueryClient = new ConvexQueryClient(<convex url from the env module>)`.
2. `new QueryClient({ defaultOptions: { queries: { queryKeyHashFn: convexQueryClient.hashFn(), queryFn:
   convexQueryClient.queryFn() } } })`, then `convexQueryClient.connect(queryClient)`.
3. Router `Wrap` renders `ConvexProvider` with `convexQueryClient.convexClient`;
   `setupRouterSsrQueryIntegration({ router, queryClient })`.

| Rule | With Convex |
|---|---|
| Key factories, query options module | Dropped: `convexQuery(api.<kind>.get, { id })` is the options |
| Loaders | Same table: `await queryClient.query({ ...convexQuery(api.<kind>.get, args), staleTime: 'static' })`; streaming with `void … .catch(noop)`; `loaderDeps` + args for search params |
| Components | Same: `useSuspenseQuery(convexQuery(...))` for main data, `useQuery` + query boundaries for side sections |
| `staleTime`, refetch and retry options | Ignored: Convex data is never stale and Convex retries over its own connection |
| `gcTime` | Matters: the subscription stays open for `gcTime` after the last reader unmounts (default 5 min) |
| Writing answers into the cache, `meta.invalidates` | Dropped: subscribed queries update themselves |
| Mutations | `useMutation({ mutationFn: useConvexMutation(api.<kind>.update) })`, or Convex's own `useMutation`; one hook file per kind still; toast-or-inline rule still applies |
| Optimistic updates | Convex's way: `useMutation(api.<kind>.update).withOptimisticUpdate((localStore, args) => …)` with `localStore.getQuery` / `setQuery`; never mutate objects in place; rollback is automatic |
| Server function rules | Become Convex function rules: argument validators (`v`) with bounds, identity from `ctx.auth` (never an id from the client), not-found for missing or not-yours, mutations return the record or id, errors for people as `ConvexError` (`stack-logging` errors.md) |
| Paginated lists | Convex's paginated queries (`paginationOpts`) with an index for stable order |

The TanStack Query adapter is marked beta and supports React only (checked 2026-12-02). Plain Convex hooks
(`data-fetching: convex`): `useQuery(api.<kind>.get, args)` returns `undefined` while loading, so every reader handles
that state; no loaders, no key factories. Logging with evlog isn't documented for Convex functions.

## Path D: Next.js

TanStack Query works the same in client components. Differences:

- Server side: route handlers (`app/api/.../route.ts`) or server actions instead of server functions; the same rules
  (session user, bounded input, not-found, return the record, mask unexpected errors).
- One `QueryClient` per request on the server and one per browser session (`useState(() => new QueryClient(...))`
  in a client provider). Prefetch in a server component with `queryClient.query(...)` and pass
  `dehydrate(queryClient)` to `HydrationBoundary` (Query's "Advanced Server Rendering" guide).
- No loaders: the server component that prefetches plays that part; `head` becomes `generateMetadata`.
- Next.js hides thrown error messages from server actions in production builds, so actions that can fail in ways
  people should see return `{ ok: false, error: { code, message } }` instead of throwing. Confirm the current
  behaviour in the Next.js docs.
