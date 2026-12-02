---
name: stack-storage
description: Sets up file uploads and file storage from docs/stack.md - Cloudflare R2 (S3 API, presigned URLs), UploadThing, Supabase Storage, or Convex file storage - with direct-to-storage uploads, server-side type and size checks, private-by-default access, owner-scoped keys, and env in Varlock. Use when the app needs file or image uploads, avatars, attachments, downloads, signed URLs, buckets, CORS for uploads, or when choosing or wiring a storage provider.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Storage

Sets up uploading, storing and serving files with the provider in `decisions.storage` (the `storage` key), each set
up directly from its own docs. No default provider and no shared adapter: the project gets code written for its one
provider. The record of who owns which file lives in the project's database (`stack-db`) or Convex.

| `storage.provider` | Reference |
|---|---|
| `r2` | [r2.md](references/r2.md) |
| `uploadthing` | [uploadthing.md](references/uploadthing.md) |
| `supabase-storage` | [supabase-storage.md](references/supabase-storage.md) |
| `convex-storage` | [convex-storage.md](references/convex-storage.md) |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.storage`, `decisions.backend`, `decisions.database`,
   `decisions.auth`, `decisions.hosting`, `decisions.web`, `project.platforms`, `layout`.
2. `storage` missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison method,
   with live prices). `storage: not-needed` → confirm with the person before adding storage.
3. Check the current official docs for the chosen provider before writing code (Context7, or the URLs in its
   reference). SDK names, limits and URL formats change.
4. Ask what is stored, for each kind of file: who may upload it, who may read it (owner, members, anyone), allowed
   types, maximum size, and whether it's ever public (e.g. avatars on a public profile).

## Steps

1. **Write down the file kinds** from the questions above as a small table in the Storage section of
   `docs/stack.md` (kind, readers, types, max size, public or private).
2. **Provider setup**: bucket(s), credentials and CORS as the provider's reference says. Separate buckets (or
   prefixes) for public and private files.
3. **Env**: declare the provider's variables in the `.env.schema` of the server code that signs or checks uploads,
   secrets `@sensitive` (on Convex, as Convex deployment env vars). Browser and native code get no storage secret.
4. **Upload flow**, the same shape for every provider:
   1. The client asks the server for permission: kind, file name, type, size.
   2. The server checks the session, the kind's rules (type, size, count), and builds the object key from the
      session's user id (never an id sent by the client), e.g. `<kind>/<userId>/<random-id>.<ext>`.
   3. The server returns a short-lived signed upload URL (or the provider's equivalent).
   4. The client uploads straight to storage.
   5. The client (or a provider callback) confirms; the server checks the stored object's real size and type and
      writes the file record (key, owner, kind, size, type) to the database. Anything that fails the check is deleted.
5. **Reading**: private files are served through short-lived signed URLs (or a route that checks access before
   streaming). Public files only from the public bucket or path.
6. **Deleting**: removing a record deletes the object too; orphaned uploads (signed but never confirmed) are cleaned
   up by a scheduled job where the stack has one.
7. Run the Check section.

## Rules

- **Uploads go direct to storage** through signed URLs where the provider allows it. Server functions have small
  request body limits (Vercel Functions accept 4.5 MB by default, checked 2026-12-02), so files never pass through
  them.
- **Validate on the server.** Type and size are checked before signing (from what the client declares) and again
  after upload (from what was stored). Trust neither the file name nor the client's MIME type alone.
- **Private by default.** A file is public only when its kind says so. Never make a whole bucket public to avoid
  signing URLs.
- **Keys scoped to the owner.** Object keys include the owner's (or organization's) id from the session, and every
  read or delete checks that the caller may access that owner's files.
- **Short expiry.** Signed upload URLs live minutes; signed read URLs live as long as the page needs (minutes to an
  hour), not days.
- **No storage secrets in client code**, web or native.
- **Errors**: storage failures become the project's `AppError` (`stack-logging`) with codes such as
  `UPLOAD_TOO_LARGE`, `UPLOAD_TYPE_NOT_ALLOWED`, `FILE_NOT_FOUND`. Missing and not-yours both answer not found.
- **Env through Varlock**, read through the generated env module, never `process.env`.
- **Logging** through evlog where used: log key, size, type and owner id; never signed URLs (they grant access).

## Check

Fix failures before reporting done:

1. `pnpm check-types`, the lint/format check and `pnpm build` pass.
2. In dev, upload an allowed file: it lands under the owner's key, the record exists, the file shows in the app.
3. A file over the size limit and a disallowed type are both refused with a clear message, and nothing is left in
   storage.
4. Signed in as another user, requesting the first user's file returns not found; its signed URL expires on time.
5. A browser upload from the dev origin works (CORS), and one from an origin not listed is refused.
6. `grep` the client bundles for the storage secret's variable name: it must not appear.
7. Deleting the record deletes the object.

## Record

Ask before changing `docs/stack.md`, then:

1. YAML: `storage: { provider: r2 }` (or `uploadthing`, `supabase-storage`, `convex-storage`).
2. Section `## Storage: <provider>`: why, what else was considered, cost (with the date checked), the file kinds
   table, buckets, public vs private, when to revisit (volume, egress, file sizes).
3. A dated line under `## Changes`, e.g. `- 2026-12-02: storage set up with R2 and presigned uploads (stack-storage).`
