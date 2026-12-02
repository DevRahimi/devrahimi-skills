# evlog with TanStack Start

TanStack Start runs on Nitro v3, so evlog plugs in as a Nitro module. Checked 2026-12-02 against evlog 2.39 and
`@tanstack/react-start` 1.170 (<https://www.evlog.dev/integrate/frameworks/tanstack-start>). In evlog 3 the module
path changes from `evlog/nitro/v3` to `evlog/nitro`; use the one for the installed major.

## Wire it

1. In the web app: `pnpm add evlog`, then `pnpm exec evlog init --dry-run`, read the plan, and run it without
   `--dry-run` (add `--no-agents`; see the skill's step on `AGENTS.md`). It writes:
   - `evlog.config.ts` at the app root: `defineEvlog({ service: '<project>-web', drain, sampling, … })`. Every option
     lives here; the Nitro module finds and bundles it.
   - `nitro.config.ts` with `modules: [evlog()]` and `experimental: { asyncContext: true }`. Without
     `asyncContext`, `useRequest()` returns nothing and events carry no business context.
   - A `.env.example`: delete it and declare the variables in `.env.schema` instead ([drains.md](drains.md)).
   The CLI needs Node 22+. If it can't run, write the two files by hand from the docs page.
2. Root route: add the error middleware by hand (the CLI doesn't edit component files):

   ```ts
   // src/routes/__root.tsx
   export const Route = createRootRouteWithContext<RouterContext>()({
     server: { middleware: [createMiddleware().server(evlogErrorHandler)] }, // from 'evlog/nitro/v3'
     // head, shellComponent, …
   })
   ```

   This turns thrown evlog errors in server routes into JSON with `message`, `status`, `why`, `fix`, `link`.
3. Optional: the `evlog/vite` plugin in `vite.config.ts` strips `log.debug()` from production builds.

## Logger accessor

```ts
import { useRequest } from 'nitro/context'
import type { RequestLogger } from 'evlog'

const log = useRequest().context.log as RequestLogger
log.set({ <kind>: { id, action: 'update' } })
```

Works in server functions, server routes and middleware (Node and Bun runtimes; check the host's runtime for
`AsyncLocalStorage` support). Wrap it once (`src/server/log.ts`: `export const requestLog = () => …`) so the cast lives
in one place. `log.fork()` isn't available here: await background work inside the handler.

## Server functions: errors and masking

A server function answers `200` with the error in the body, so the route error handler never sees it and the event
would record a success. Two pieces in `src/start.ts` fix that and keep unexpected errors out of the browser:

```ts
// src/start.ts (sketch; names from the project's errors module)
const errorMiddleware = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  try {
    return await next()
  } catch (error) {
    if (isRedirect(error) || isNotFound(error)) throw error   // router control flow
    requestLog().error(error instanceof Error ? error : new Error(String(error)))
    if (isAppError(error)) throw error                          // meant for people
    throw appErrors.INTERNAL()                                  // everything else is masked
  }
})

const appErrorAdapter = createSerializationAdapter({          // from '@tanstack/react-router'
  key: 'app-error',
  test: EvlogError.isEvlogError,                              // brand check, not instanceof
  toSerializable: (error) => {
    const { message, status, code, why, fix, link, data } = parseError(error)
    return { message, status, code, why, fix, link, fields: data?.fields }  // name every data field you send
  },
  fromSerializable: ({ fields, ...rest }) => createError({ ...rest, data: fields ? { fields } : undefined }),
})

export const startInstance = createStart(() => ({
  requestMiddleware: [createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === 'serverFn' })],
  functionMiddleware: [errorMiddleware],
  serializationAdapters: [appErrorAdapter],
}))
```

- Without the adapter an evlog error arrives as a plain `Error` with only its message; `code`, `status`, `why`, `fix`
  are lost. TanStack's types reject loose `Record<string, unknown>` payloads, so list each `data` field you send.
- `createSerializationAdapter` wasn't in TanStack's docs yet when checked (2026-12-02); it is exported from
  `@tanstack/react-router` 1.170. Confirm against the installed version.
- Defining `src/start.ts` turns off Start's automatic CSRF middleware for server functions, so add it as above.
- Check that `errorMiddleware` catches a handler's throw in the installed version: throw a plain `Error` from a test
  server function; the browser must receive the `INTERNAL` message, and the terminal must show the original error on
  the request's event.

## Drains and enrichers

Set `drain` and `enrich` in `evlog.config.ts` ([drains.md](drains.md)). Nitro plugins hooking `evlog:drain`,
`evlog:enrich` and `evlog:emit:keep` (in `server/plugins/`) also work and run alongside the file. Call `flush()` on a
buffered pipeline at shutdown if the framework doesn't.

## Check

- `pnpm dev`, load a page that calls a server function: the terminal shows one event per request with the user id and
  your `log.set` fields.
- `pnpm exec evlog doctor` passes; `pnpm exec evlog map` lists server functions and routes without dark entry points
  you care about.
- `pnpm build` and run the production output once: events print as JSON with redaction on.
