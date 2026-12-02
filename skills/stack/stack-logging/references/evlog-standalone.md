# evlog in scripts, jobs and other runtimes

For code outside a request: seed scripts, migrations, cron jobs, queue workers, CLIs. Checked 2026-12-02 against evlog
2.39 (<https://www.evlog.dev/integrate/frameworks/standalone>).

## Wire it

```ts
initLogger({ env: { service: '<project>-<job>' }, drain })   // from 'evlog'; drain from drains.md, in a pipeline
const log = createLogger({ job: '<name>' })
log.set({ processed: 120, skipped: 3 })
log.emit()
await drain.flush()                                           // before the process exits
```

- One logger per logical operation (`createLogger`), or `createRequestLogger({ method, path })` for things that look
  like requests (webhook replays).
- Load `evlog.config.ts` with `toLoggerConfig(config)` when the script lives in an app that has one.
- Errors: `log.error(error)`, `log.emit()`, then exit non-zero. Print `parseError(error)`'s `message`, `why` and `fix`
  for whoever runs the script.

## Frameworks not covered here

evlog also documents Express, Fastify, Elysia, NestJS, SvelteKit, React Router, Astro, AWS Lambda and Nuxt. Use their
pages at <https://www.evlog.dev/integrate/frameworks/overview> with the same rules ([wide-events.md](wide-events.md),
[errors.md](errors.md)). Convex functions and Expo apps have no documented evlog integration: don't use evlog there
unless that changes; Convex uses `ConvexError` for app errors and its own dashboard logs.
