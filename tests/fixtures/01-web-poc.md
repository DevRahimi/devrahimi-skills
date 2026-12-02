# 01: Web proof of concept

## Brief

> I want to quickly try out an idea: a page where I paste a list of recipes and it groups them by ingredient. Just
> for me, to see if it's useful. Web only. Call it recipe-sort.

## Answers

| Question | Answer |
|---|---|
| Proof of concept or product? | Proof of concept |
| Sign in? | No |
| Email, uploads, AI? | No |
| Hosting | Vercel is fine |
| UI | Nothing fancy |

## Expected

**Fixed:** pnpm, Turborepo, TanStack Start, Zod, Varlock, Oxlint + Oxfmt via Ultracite with lefthook, Vercel.

**Discussed:** data (lean: SQLite file or Docker Postgres with Drizzle, offered as the first suggestion), web UI.

**Not raised / `not-needed`:** auth, email, storage, AI, native, Effect, API layer (built-in backend is enough).

**Priced:** none required (proof of concept on free tiers); data may mention cost in one line.

**Design skills:** asked about briefly (it has a UI); a "no" is fine.

**Expected decisions:**

```yaml
project: { tier: poc, platforms: [web] }
decisions:
  web: tanstack-start
  backend: [framework-routes]
  api: none
  database: { engine: sqlite, local: file }   # or postgres + docker, if the person prefers
  orm: drizzle
  auth: not-needed
  email: not-needed
  storage: not-needed
  ai: not-needed
  native: not-needed
```
