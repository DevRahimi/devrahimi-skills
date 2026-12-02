# Convex file storage (`storage.provider: convex-storage`)

Files stored by Convex itself, referenced by storage ids in your documents. Only for projects whose backend is
Convex (`backend` has `convex`).

Sources to re-check at run time:

- Upload files: https://docs.convex.dev/file-storage/upload-files
- Serve files: https://docs.convex.dev/file-storage/serve-files
- File metadata: https://docs.convex.dev/file-storage/file-metadata
- Delete files: https://docs.convex.dev/file-storage/delete-files
- Limits and pricing: https://docs.convex.dev/production/state/limits and https://www.convex.dev/pricing

## Facts (checked 2026-12-02)

| Item | Value |
|---|---|
| Upload URL | `ctx.storage.generateUploadUrl()` in a mutation; the URL expires in 1 hour |
| Upload | Client `POST`s the file to the URL with `Content-Type: file.type`; the response JSON has `{ storageId }` |
| Size | No file size limit on upload URLs; the upload `POST` has a 2-minute timeout |
| Storing the id | `v.id("_storage")` in the schema and in mutation args |
| Metadata | `ctx.db.system.get("_storage", storageId)` in queries and mutations: `size`, `contentType`, `sha256`, `_creationTime` (`ctx.storage.getMetadata` is deprecated) |
| Serving | `ctx.storage.getUrl(storageId)`: anyone with the URL can read the file; deleting the file revokes it. For access checks on every request, serve from an HTTP action that checks the caller first (responses limited to 100 MiB) |
| Deleting | `ctx.storage.delete(storageId)` |

## Steps

1. Schema (`packages/backend/convex/schema.ts`): a `files` table (or a field on the owning document) with
   `storageId: v.id("_storage")`, `ownerId`, `kind`, `size`, `contentType`, and an index by owner.
2. `generateUploadUrl` mutation: check `ctx.auth` for the user, check the kind's declared type and size, return
   `await ctx.storage.generateUploadUrl()`.
3. Client: request the URL right before uploading, `POST` the file, read `storageId`.
4. `saveFile` mutation (args validated with Convex validators): check the user, load `_storage` metadata, delete the
   file with `ctx.storage.delete` if `size` or `contentType` breaks the kind's rules (throw the project's error), else
   insert the record with the session's user as owner.
5. Reading: a query that checks access and returns `ctx.storage.getUrl(storageId)` only for files the caller may
   read. Treat that URL as a capability: don't log it, don't put it in public pages for private files. For strict
   per-request checks, serve through an HTTP action.
6. Deleting: a mutation that checks access, calls `ctx.storage.delete`, and removes the record.
7. Orphans: a cron that deletes `_storage` entries older than a day with no record pointing at them.

## Notes

- Convex functions read and write env through the Convex dashboard or CLI, not Varlock; nothing in this setup needs a
  secret on the client.
- Large or heavily downloaded files may cost less on R2; on Convex use the `@convex-dev/r2` component for that (see
  [r2.md](r2.md#on-convex)) and record the switch.
