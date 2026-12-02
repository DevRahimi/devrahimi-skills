# The app error type

One error type per project for failures a person should hear about. Everything else is unexpected: logged in full,
shown to people as a generic message. Written fresh in each project from these rules; no shared package.

evlog facts below were checked on 2026-12-02 against evlog 2.39 (<https://www.evlog.dev/learn/structured-errors>);
check them again before writing code.

Contents: [Shape](#shape) · [With evlog](#with-evlog) · [Without evlog](#without-evlog) ·
[Recognising it](#recognising-it) · [Across the network](#across-the-network) · [Masking](#masking) ·
[Helpers](#helpers) · [Rules](#rules)

## Shape

| Field | For | Reaches the browser |
|---|---|---|
| `message` | One sentence for the person: what happened, in their words | yes |
| `code` | Stable id to branch on: `'<area>.UPPER_SNAKE'`, e.g. `'<kind>.TITLE_TAKEN'`, `'auth.SIGNED_OUT'` | yes |
| `status` | HTTP status: 400/422 invalid, 401 signed out, 403 not allowed, 404 not found, 409 conflict, 429 limited, 500 ours | yes |
| `why` | The technical reason, for whoever debugs it | yes (write it so it may be read) |
| `fix` | What the person (or caller) can do about it | yes |
| `data` | Values the client branches on, e.g. `{ fields: { title: 'Already used' } }` for forms, `{ retryAfter: 30 }` | yes |
| `internal` | Server-only context for logs (ids, provider codes) | no |
| `cause` | The original error | no |

Codes are the contract; messages can change. A small set of shared codes covers most cases: `app.INVALID_INPUT`,
`app.SIGNED_OUT`, `app.FORBIDDEN`, `app.NOT_FOUND`, `app.CONFLICT`, `app.RATE_LIMITED`, `app.INTERNAL`. Add area codes
only when the client does something different for them.

## With evlog

Build the app error on evlog's own error: an `EvlogError` that always has a `code`. evlog then logs `why`, `fix`,
`code` and `internal` on the request's wide event, returns them (minus `internal`) in HTTP error bodies, and
`parseError()` reads them back on the client.

- Define errors in one module, `src/lib/errors.ts` (or `packages/api/src/errors.ts` when an API package owns the
  server code), with evlog's catalogs:

  ```ts
  import { defineErrorCatalog } from 'evlog'

  export const appErrors = defineErrorCatalog('app', {
    NOT_FOUND: { status: 404, message: 'We could not find that.' },
    INTERNAL: { status: 500, message: 'Something went wrong. Please try again.' },
    // …the shared codes
  })

  export const <kind>Errors = defineErrorCatalog('<kind>', {
    TITLE_TAKEN: { status: 409, message: 'That title is already used.', fix: 'Pick another title.' },
  })
  ```

  Throw with `throw <kind>Errors.TITLE_TAKEN({ data: { fields: { title: 'Already used' } } })`. Call-site overrides
  (`why`, `internal`, `cause`, `data`) are allowed. For a one-off, `createError({ code, message, status, … })` with a
  code from the list.
- Optional: augment evlog's `RegisteredErrorCatalogs` interface so codes autocomplete everywhere.
- `createError({ data })` needs evlog 2.28+, `EvlogError.isEvlogError` needs 2.23+ (checked 2026-12-02).

## Without evlog

Where evlog isn't used, keep the same fields and the same code list:

- **Convex functions**: throw `new ConvexError({ code, message, status?, data? })` (from `convex/values`). Convex sends
  `ConvexError` data to the client and hides other errors' details in production. Read it back from `error.data`.
- **Native app (Expo)**: it only receives errors from the API; `messageOf` reads `code` and `message` from whatever
  shape the API client gives (oRPC, tRPC or Convex error data).

## Recognising it

An error is an app error when it carries a `code` from the project's list. Check the code, never `instanceof`: errors
cross the network and may come from another copy of a module.

```ts
const appCodes = new Set<string>([...appErrors._codes, ...<kind>Errors._codes])

export function isAppError(error: unknown): boolean {
  const { code } = parseError(error) // evlog; reads code from EvlogError, HTTP bodies and plain objects
  return typeof code === 'string' && appCodes.has(code)
}
```

`parseError` also returns Node codes such as `ECONNRESET`, which is why the check uses the project's list.

## Across the network

| Where | How the error reaches the client |
|---|---|
| TanStack Start server functions | Start only sends `message` for a plain `Error`. Register a serialization adapter in `src/start.ts` (`createSerializationAdapter` from `@tanstack/react-router`, key e.g. `'app-error'`, `test: EvlogError.isEvlogError`, sending `message, status, code, why, fix, link` plus any `data` field you name, rebuilt with `createError`). Exact code in [evlog-tanstack-start.md](evlog-tanstack-start.md). |
| Start server routes, Nitro, Next.js `withEvlog`, Hono `onError` | JSON body `{ message, status, data: { code, why, fix, link, …data } }`; the client calls `parseError()` on `{ data: await res.json(), status }` |
| oRPC | `evlog/orpc` turns evlog errors into `ORPCError`s; the client reads them with oRPC's error helpers |
| tRPC | Put `code`, `why`, `fix` and `data` into the error shape with tRPC's `errorFormatter`; check its current API |
| Convex | `ConvexError` data |
| Next.js server actions | Return `{ ok: false, error: { code, message, data } }` for expected failures; thrown messages are hidden in production builds |

## Masking

Unexpected errors never reach the browser. At each server entry point:

1. Let framework control flow through untouched (`redirect()`, `notFound()`).
2. Log the error on the request's wide event (`log.error(error)`), with its stack and `cause`.
3. App error → send it as is. Anything else → send `appErrors.INTERNAL()` instead.

Where this lives per framework: Start, a global function middleware plus the route error handler
([evlog-tanstack-start.md](evlog-tanstack-start.md)); Next.js, [evlog-nextjs.md](evlog-nextjs.md); Hono, `app.onError`
([evlog-hono.md](evlog-hono.md)); oRPC, [evlog-orpc.md](evlog-orpc.md). evlog's request logging replaces any custom
error-logging middleware: don't add a second logger or a `console.error` in a catch block.

## Helpers

Three small functions in the errors module, used by every UI and by the data layer:

| Helper | Returns |
|---|---|
| `isAppError(error)` | `true` when the error's `code` is one of the project's codes |
| `messageOf(error, fallback)` | The error's `message` when it is an app error, otherwise `fallback` |
| `statusOf(error)` | The app error's `status` (`404` for a router `notFound`), otherwise `undefined`; used by the query retry rule |

Forms also get `toFormErrors(error)` (in `stack-data`'s form folder): `data.fields` onto fields, the message onto the
form.

## Rules

- One error type, one module, one code list per project.
- Every thrown error that a person should read is an app error with a `code`; anything else is a bug and is masked.
- `message` is written for the person, `why` for the developer, `fix` only when someone can act on it.
- Secrets and personal data never go in `message`, `why`, `fix` or `data`; use `internal` for server-only context.
- Branch on `code`, never on message text or `instanceof`.
- No `console.log`/`console.error` for errors in server code; evlog records them.
