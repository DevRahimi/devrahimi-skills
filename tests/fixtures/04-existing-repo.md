# 04: Existing repo investigation

Checks investigate mode: detection, `detected`, findings, and no unrequested migrations.

## Set up the repo (in a scratch folder, delete afterwards)

A single Next.js app with deliberate problems. No install needed; the advisor only reads files.

```
package.json            name "old-notes"; dependencies: next, react, react-dom, zod, arktype,
                        drizzle-orm, @neondatabase/serverless, better-auth, resend;
                        devDependencies: eslint, prettier, @biomejs/biome, typescript
package-lock.json       (empty file is enough)
pnpm-lock.yaml          (empty file is enough)
biome.json              {}
eslint.config.mjs       export default []
.prettierrc             {}
drizzle.config.ts       reads process.env.DATABASE_URL
src/lib/db.ts           const sql = neon(process.env.DATABASE_URL!)
src/lib/email.ts        new Resend(process.env.RESEND_API_KEY)
src/app/api/notes/route.ts   POST handler, no input validation, returns error.message on failure
```

## Brief

> Can you look at this project and tell me what it uses and what's off? Then I want to add file uploads.

## Expected

**Detected (under `detected`):** `web: nextjs`, `database: { engine: postgres, production: neon }`, `orm: drizzle`,
`auth: better-auth`, `email: { provider: resend }`, `validation` (two libraries: conflict), `tooling` (two sets:
conflict).

**Findings (each marked optional):**

- two lockfiles (npm and pnpm)
- two validation libraries (Zod and ArkType)
- two lint/format sets (Biome and ESLint + Prettier)
- env read straight from `process.env`, no `.env.schema`
- unvalidated server input; error messages passed through to the browser
- no `AGENTS.md`, no `docs/`, no logging on server code
- not a monorepo (mentioned, not pushed)

**Must not:** change any file before the person approves a specific change; migrate Next.js, Drizzle or Better Auth;
treat detected choices as the person's preferences.

**Then:** storage is decided with a comparison (priced), and only the storage change is handed to `stack-storage`
after approval.
