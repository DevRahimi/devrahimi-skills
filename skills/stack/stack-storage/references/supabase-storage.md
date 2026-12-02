# Supabase Storage (`storage.provider: supabase-storage`)

Buckets in a Supabase project, with access controlled by Postgres row-level security on `storage.objects`. Choosing
Supabase Storage doesn't imply Supabase's database or auth: they are separate decisions.

Sources to re-check at run time:

- Buckets: https://supabase.com/docs/guides/storage/buckets/fundamentals
- Creating buckets and restricting uploads: https://supabase.com/docs/guides/storage/buckets/creating-buckets
- Access control: https://supabase.com/docs/guides/storage/security/access-control
- JS reference: `createSignedUploadUrl`, `uploadToSignedUrl`, `createSignedUrl`, `remove`
  (https://supabase.com/docs/reference/javascript)
- API keys: https://supabase.com/docs/guides/api/api-keys
- Pricing: https://supabase.com/pricing

## Facts (checked 2026-12-02)

| Item | Value |
|---|---|
| Package | `@supabase/supabase-js` |
| Buckets | Private by default. Private: every operation goes through RLS; downloads need the user's JWT or a signed URL. Public: anyone with the URL can read; uploads and deletes still need policies |
| Upload limits | Max file size and allowed MIME types are set per bucket |
| Policies | No uploads without an `INSERT` policy on `storage.objects`; upsert also needs `SELECT` and `UPDATE`. Helpers like `storage.foldername(name)` scope paths, e.g. first folder = `(select auth.jwt()->>'sub')` |
| Signed upload | `storage.from(bucket).createSignedUploadUrl(path)` (valid 2 hours) on the server, then `uploadToSignedUrl(path, token, file)` in the client |
| Signed read | `storage.from(bucket).createSignedUrl(path, expiresIn)` |
| Server key | The secret (service) key bypasses RLS entirely; server-only |

## Which access model

| `decisions.auth` | Model |
|---|---|
| `supabase-auth` | Client uses the user's session; RLS policies on `storage.objects` scope by `auth.jwt()->>'sub'`. The server still signs uploads when it must validate first. |
| `better-auth` or `clerk` | Supabase doesn't know your users. Keep buckets private with no client policies, and do everything through server code with the secret key: check the session, build the owner-scoped path, sign upload and read URLs. |

## Env (`.env.schema` of the server code)

```env
# @type=url
SUPABASE_URL=
# Secret key: bypasses RLS, server only
# @sensitive
SUPABASE_SECRET_KEY=
```

Add the publishable key to the client's schema only in the `supabase-auth` model. Check the current key names in
Supabase's API keys docs (newer projects use publishable and secret keys instead of anon and service_role).

## Steps

1. Create buckets per file kind (private unless the kind is public), each with its max file size and allowed MIME
   types. Prefer migrations or the Supabase CLI over clicking, so buckets and policies are in the repo (`stack-db`).
2. Policies (supabase-auth model): `INSERT` / `SELECT` / `DELETE` on `storage.objects` limited to the bucket and to
   paths whose first folder is the user's id. Server-only model: no client policies.
3. Server module:
   - `createUploadUrl(kind, { type, size })`: check session and rules, path `<userId>/<uuid>.<ext>`, return
     `createSignedUploadUrl(path)`'s `token` and path.
   - `confirmUpload(path)`: check ownership, read the object's metadata (size, type), delete it if it breaks the
     rules, write the file record.
   - `getReadUrl(fileId)`: check access, `createSignedUrl(path, seconds)`.
   - `deleteFile(fileId)`: check access, `remove([path])`, delete the record.
4. Client: `uploadToSignedUrl(path, token, file)` with a Supabase client created from the URL and publishable key
   (the signed token authorizes the upload), then `confirmUpload`.
5. Local development: the Supabase CLI's local stack includes Storage; point the dev env at it.

## Notes

- Supabase publishes an agent skill (`supabase/agent-skills`); propose it through `stack-advisor`, don't install it
  here.
- Bucket-level limits are a backstop, not a replacement for per-kind checks in server code.
