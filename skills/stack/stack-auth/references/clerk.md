# Clerk

For `auth: clerk`. Hosted users, sessions and sign-in UI. No `packages/auth` and no auth tables: each app wires
Clerk's SDK for its framework. Docs: <https://clerk.com/docs>, TanStack Start
<https://clerk.com/docs/tanstack-react-start/getting-started/quickstart>, Next.js
<https://clerk.com/docs/nextjs/getting-started/quickstart>, Expo <https://clerk.com/docs/expo/getting-started/quickstart>,
Convex <https://docs.convex.dev/auth/clerk>. Clerk moved to "Core 3" in 2026 with package and component renames; check
the upgrade guide if older examples show up. Facts below checked 2026-12-02.

The person creates the Clerk application and enables the sign-in methods in the dashboard, then pastes keys. Clerk
offers an init CLI (`pnpm dlx clerk@latest init --framework <name>`); in a monorepo prefer the manual steps so files
land in the right app, or run it inside the app folder and review what it wrote.

## Env

| Variable | Where | Kind |
|---|---|---|
| Publishable key (`VITE_CLERK_PUBLISHABLE_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`) | each app's `.env.schema` | public |
| `CLERK_SECRET_KEY` | web app / server `.env.schema` | sensitive |
| `CLERK_JWT_ISSUER_DOMAIN` (Frontend API URL) | Convex deployment (`convex env set`) | not secret, server-side |

Clerk's SDKs read these names themselves, so keep them as documented even where `stack-env` prefers unprefixed names;
declare them in the schema so they're validated.

## TanStack Start (`@clerk/tanstack-react-start`)

1. `src/start.ts`: `createStart(() => ({ requestMiddleware: [createCsrfMiddleware(), clerkMiddleware()] }))`.
   `clerkMiddleware` from `@clerk/tanstack-react-start/server`; `createStart` and `createCsrfMiddleware` from
   `@tanstack/react-start`. Defining `src/start.ts` turns off Start's automatic CSRF middleware, so add it back.
2. `<ClerkProvider>` from `@clerk/tanstack-react-start` inside `<body>` in the root route.
3. Server: `const { userId } = await auth()` (from `@clerk/tanstack-react-start/server`) inside server functions. Put
   it in the auth function middleware that throws the unauthenticated `AppError` and passes `userId` in context.
4. Pages: the protected layout's `beforeLoad` calls a server function that returns `userId`, and redirects when null.
5. UI: `<SignInButton>`, `<UserButton>`, `<Show when="signed-in">` (Core 3 replaced `<SignedIn>`/`<SignedOut>`).

## Next.js (`@clerk/nextjs`)

1. `proxy.ts` (Next.js 16+; `middleware.ts` before) exports `clerkMiddleware()` from `@clerk/nextjs/server`, with the
   matcher from the quickstart. It sets up auth; protecting routes is still explicit.
2. `<ClerkProvider>` in the root layout.
3. `const { userId } = await auth()` (from `@clerk/nextjs/server`) in server components, route handlers and every
   server action.

## Convex

1. In the Clerk dashboard, activate the Convex integration (no JWT template needed any more; checked 2026-12-02).
2. `convex/auth.config.ts`: `providers: [{ domain: <CLERK_JWT_ISSUER_DOMAIN>, applicationID: "convex" }]`, reading the
   domain through Convex's typed `env` (declared in `defineApp({ env })`) when available, as Convex's Clerk page shows.
3. Set `CLERK_JWT_ISSUER_DOMAIN` on each deployment with `convex env set`.
4. Client: `<ConvexProviderWithClerk client={convex} useAuth={useAuth}>` from `convex/react-clerk`, inside
   `<ClerkProvider>`; `useAuth` from the framework's Clerk package. For TanStack Start SSR follow Convex's TanStack
   Start + Clerk guide (`getToken()` without a template).
5. Convex functions use `ctx.auth.getUserIdentity()`; `identity.subject` is the Clerk user id. Store it as `ownerId`.
6. Keep a `users` table in sync with Clerk through a webhook if the app needs user data in queries (`stack-api`'s
   `convex-http.md`, verified with `svix`).

## Expo (`@clerk/expo`)

- Package renamed from `@clerk/clerk-expo` (checked 2026-12-02). `<ClerkProvider publishableKey tokenCache>` with
  `tokenCache` from `@clerk/expo/token-cache`; add `expo-secure-store` and the `@clerk/expo` config plugin to
  `app.json` as the quickstart shows. Install native packages with `expo install`.
- Calls to a non-Convex API send `await getToken()` as a bearer token; the server verifies it with Clerk's backend
  SDK.

## Rules

- Users live in Clerk. Store only the Clerk user id (and organisation id) as owner columns; copy profile fields only
  through webhooks, never trusted from the browser.
- Webhooks are verified (`svix`) before use.
- Check cost per monthly active user before launch; record it with the date.

Re-check at run time: package names (Core 3 renames), `proxy.ts` vs `middleware.ts`, Convex integration steps.
