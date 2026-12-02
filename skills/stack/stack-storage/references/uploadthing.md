# UploadThing (`storage.provider: uploadthing`)

A hosted upload service with a typed "file router" on your server and ready-made React components. Files go from the
browser straight to UploadThing; your server only authorizes and receives the completion callback.

Sources to re-check at run time:

- TanStack Start: https://docs.uploadthing.com/getting-started/tanstack-start
- Next.js App Router: https://docs.uploadthing.com/getting-started/appdir
- File routes: https://docs.uploadthing.com/file-routes
- Theming (Tailwind v4): https://docs.uploadthing.com/concepts/theming
- Server API (`UTApi`, deleting, signed URLs for private files): https://docs.uploadthing.com/api-reference/ut-api
- Expo: https://docs.uploadthing.com/getting-started/expo
- Pricing: https://uploadthing.com/pricing

## Facts (checked 2026-12-02)

| Item | Value |
|---|---|
| Packages | `uploadthing`, `@uploadthing/react` (7.x at the time of checking) |
| Env | `UPLOADTHING_TOKEN` |
| File router | `createUploadthing()` (from `uploadthing/server`, or `uploadthing/next` on Next.js); routes like `f({ image: { maxFileSize: "4MB", maxFileCount: 1 } }).middleware(async ({ req }) => { … return { userId } }).onUploadComplete(async ({ metadata, file }) => { … })` |
| Refusing | Throw `UploadThingError` in `middleware` to block the upload; the return value becomes `metadata` |
| Route handler | `createRouteHandler({ router })`: from `uploadthing/server` (generic, returns handlers for GET and POST) or `uploadthing/next` (exports `GET`, `POST`) |
| Components | `generateUploadButton<Router>()`, `generateUploadDropzone<Router>()`, `generateReactHelpers<Router>()` (`useUploadThing`) from `@uploadthing/react` |
| Styling | Tailwind v4: `@import "uploadthing/tw/v4";` plus `@source` pointing at `@uploadthing/react/dist`; without Tailwind: `import "@uploadthing/react/styles.css"` |
| Next.js SSR | Render `<NextSSRPlugin routerConfig={extractRouterConfig(router)} />` (from `@uploadthing/react/next-ssr-plugin`) in the root layout to avoid a loading state |

## Steps

1. Install in the web app: `pnpm --filter @example-app/web add uploadthing @uploadthing/react`.
2. Declare `UPLOADTHING_TOKEN` (`@sensitive`) in the web app's `.env.schema`. If UploadThing reads it from the
   environment by itself, still declare it so Varlock validates it; pass it explicitly if the API allows (`token`
   option of `createRouteHandler`, check the docs).
3. File router in a server-only module (e.g. `src/server/uploadthing.ts`): one route per file kind with its types,
   max size and count. `middleware` checks the session and returns `{ userId }`; `onUploadComplete` writes the file
   record (key, owner, kind, size, type) and returns what the client needs.
4. Route handler at `/api/uploadthing`:
   - TanStack Start: a server route, `createFileRoute("/api/uploadthing")({ server: { handlers: { GET: ({ request })
     => handlers(request), POST: ({ request }) => handlers(request) } } })` with `handlers` from `createRouteHandler`.
     UploadThing's own Start guide was written for an older Start API (`createAPIFileRoute`); follow the current
     Start server-routes docs for the route shape.
   - Next.js: `app/api/uploadthing/route.ts` exporting `GET` and `POST` from `createRouteHandler` of
     `uploadthing/next`.
5. Typed components in `src/utils/uploadthing.ts` with the router type; use them in pages.
6. Styling per `decisions.web-ui` (Tailwind v4 import, or the plain stylesheet for `bespoke`).
7. Private files: check the docs for the app's ACL setting and how to get signed URLs through `UTApi`; serve private
   files only through a route that checks access.
8. Deleting: `UTApi.deleteFiles(key)` from server code when a record is deleted.

## Notes

- The size and type limits in the file router are enforced by UploadThing; still check the record against the
  kind's rules in `onUploadComplete`.
- Expo: UploadThing has an Expo integration (`@uploadthing/expo`); check its docs before using it from
  `apps/native`.
