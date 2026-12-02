# evlog with oRPC

For `packages/api` when `api: orpc`, whether served from Start, Next.js or Hono. Checked 2026-12-02 against evlog 2.39
(<https://www.evlog.dev/integrate/frameworks/orpc>). tRPC has no evlog integration page; with tRPC, log through the
host framework's integration (Start, Next.js or Hono) and map app errors in tRPC's `errorFormatter`.

## Wire it

1. In the package that builds the router: `pnpm add evlog`. Create `evlog.config.ts` (`defineEvlog({ service })`)
   and call `initLogger(toLoggerConfig(config))` once at startup.
2. Base procedure: `const base = os.$context<EvlogOrpcContext>().use(evlog())` (both from `evlog/orpc`). Every
   procedure builds on `base`, so each call gets `context.log` and its operation name on the event.
3. Handler: `withEvlog(new RPCHandler(router), toMiddlewareOptions(config))` (or around `OpenAPIHandler`).
4. If the host framework also runs evlog (Start, Next.js, Hono), check that one request produces one event, not two;
   keep the wrapper closest to the procedures and exclude the RPC path in the outer one if needed.

## Use it

- In procedures: `context.log.set({ … })`; deeper: `useLogger()` from `evlog/orpc`. Background work:
  `log.fork(...)`.
- Throw app errors (`createError` or catalog factories). `evlog()` records them on the event and turns them into
  `ORPCError`s with `code`, `status`, `message` and `data: { why, fix, link }`.
- Clients read errors with oRPC's helpers (`safe()`, `isDefinedError` from `@orpc/client`); `messageOf` reads `code`
  and `message` from that error.

## Masking

oRPC's docs say errors that aren't `ORPCError`s can be converted to `INTERNAL_SERVER_ERROR`, but don't say the
original message is hidden (checked 2026-12-02). Throw a plain `Error` from a procedure and look at the response. If
the original message gets through, add one base middleware that logs (`context.log.error(error)`) and rethrows
anything that isn't an app error as `appErrors.INTERNAL()`.

## Check

- Call a procedure: one event with `operation` and your fields.
- A procedure throwing an app error returns its `code` and status to the client.
