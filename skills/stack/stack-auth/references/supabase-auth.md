# Supabase Auth

For `auth: supabase-auth`. Users live in the Supabase project's `auth` schema. This is separate from the database
decision: it needs a Supabase project, but the app's tables may still be reached through Drizzle. Docs:
<https://supabase.com/docs/guides/auth/server-side/creating-a-client>,
<https://supabase.com/docs/guides/getting-started/quickstarts/tanstack>,
<https://supabase.com/docs/guides/database/postgres/row-level-security>,
<https://supabase.com/docs/guides/api/api-keys>. Supabase publishes an agent skill (`supabase/agent-skills`); propose
it. Facts below checked 2026-12-02.

## When it's worth it

| Situation | Fit |
|---|---|
| Browsers or apps query Supabase directly (`supabase-js`, Realtime) and row-level security enforces who sees what | Good: RLS keyed to `auth.uid()` is the point |
| Already on Supabase for the database and want hosted auth with no per-user cost at low volume | Reasonable |
| All data access goes through Drizzle on the server | Weak: RLS doesn't apply to a privileged server connection, so the main advantage is gone. Mention Better Auth as the alternative before going ahead. |

## Install and keys

```bash
pnpm --filter <scope>/web add @supabase/supabase-js @supabase/ssr
```

- Keys: publishable (`sb_publishable_…`, public) and secret (`sb_secret_…`, sensitive, server-only, bypasses RLS).
  The legacy `anon`/`service_role` keys were being deprecated in early 2027 (checked 2026-12-02); use the new ones.
- `.env.schema` of each app: project URL and publishable key (public); secret key only where server code needs admin
  access. The quickstarts use `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_…`; read them
  through the env module either way.

## Clients

- Server: `createServerClient(url, key, { cookies: { getAll, setAll } })` per request. `setAll(cookies, headers)`
  writes the cookies **and** the headers it's given (signature changed recently; checked 2026-12-02).
  - TanStack Start: `getCookies`, `setCookie`, `setResponseHeader` from `@tanstack/react-start/server`, in
    `src/lib/supabase/server.ts` (a server-only module).
  - Next.js: `cookies()` from `next/headers`; session refresh in `proxy.ts` (16+) or `middleware.ts` (15 and below).
- Browser: `createBrowserClient(url, key)`.
- Expo: `createClient` from `@supabase/supabase-js` with secure storage for the session, following the Expo guide.

## Verifying the user on the server

- Use `supabase.auth.getClaims()` to protect pages and server functions (verifies the JWT). `getUser()` makes a
  network call; use it when a fresh user record is needed. Never trust `getSession()` on the server.
- Auth middleware: create the server client, `getClaims()`, throw the unauthenticated `AppError` if missing, pass
  `userId = claims.sub` in context.
- Protected pages: the layout's `beforeLoad` (TanStack Start) or the server component (Next.js) calls that check.

## Row-level security

Enable RLS on every table in exposed schemas. One policy per operation, keyed to the signed-in user:

```sql
create policy "<kind>: owner reads" on public.<kind>s
  for select to authenticated
  using ((select auth.uid()) = owner_id);
```

- `(select auth.uid())` runs once per statement instead of per row.
- `insert` uses `with check`; `update` uses both `using` and `with check`.
- Index `owner_id`.
- With Drizzle owning the schema, write policies in Drizzle (`pgPolicy`, see Drizzle's RLS docs) or in migrations, in
  one place. Test them with two users.

## Drizzle on the server with Supabase Auth

When server code queries through Drizzle with the database URL, it connects as a privileged role and RLS is bypassed.
Every query then filters by the `userId` from `getClaims()` (the owner rule in `stack-db`). Owner columns reference
`auth.users.id` (uuid).

## Rules

- Secret key never reaches a browser or app bundle.
- Redirect URLs (local, preview, production, native scheme) are listed in the Supabase dashboard's auth settings.
- Email templates and SMTP: Supabase's default sender is rate-limited; production needs custom SMTP (coordinate with
  `stack-email`).

Re-check at run time: key names, `setAll` signature, `getClaims` guidance, framework quickstarts.
