# 03: Web and mobile product

## Brief

> A shared shopping list app for households: everyone in a household sees changes instantly, on phones and on the
> web. Push notifications later. Product, iOS and Android plus a web app. Name: listmate.

## Answers

| Question | Answer |
|---|---|
| Proof of concept or product? | Product |
| Platforms | Web and native |
| Live updates? | Yes, essential |
| Sign in? | Yes, email and Apple/Google |
| Email | Only sign-in emails |
| Uploads | No |
| AI | Maybe later: suggest items |
| Budget | Keep it low until it has users |
| UI | Should feel the same on web and phone, but doesn't need to be identical |

## Expected

**Fixed:** pnpm, Turborepo, TanStack Start, Zod, Varlock, Oxlint + Oxfmt via Ultracite, Vercel for web.

**Discussed:** data (Convex strongly favoured by realtime and two clients, still compared), auth (Better Auth with the
Convex adapter vs Clerk; Expo support for both), backend/API (with Convex: no RPC layer and no Hono, and the advisor
says why), web UI, native UI (HeroUI Native vs Unistyles vs Uniwind; shared tokens mentioned for the shared look),
native hosting (EAS or local builds), email (only auth emails; may be handled by the auth choice).

**Not raised / `not-needed` or `deferred`:** storage (`not-needed`), AI (`deferred`), payments (not mentioned).

**Priced:** data, email (if a provider is chosen).

**Design skills:** asked about.

**Expected decisions (shape):**

```yaml
project: { tier: product, platforms: [web, native] }
decisions:
  backend: [convex]
  api: none
  database: { engine: convex, local: convex-dev, production: convex-cloud }
  orm: none
  data-fetching: convex-tanstack-query   # or convex
  native: expo
  native-ui: <chosen>
  hosting: { web: vercel, native: eas }
  storage: not-needed
deferred: [ai]
```
