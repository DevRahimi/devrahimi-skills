# Investigate: existing projects

Work out what a project already uses, record it, and find gaps and conflicts. Read; don't change anything until the
person approves a specific change.

## 1. Inventory

Read, in this order:

1. Root: `package.json`, lockfile (which package manager), `pnpm-workspace.yaml` / `workspaces`, `turbo.json`,
   `nx.json`, `.npmrc`, `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/`, `skills-lock.json`, `docs/stack.md` (if it
   exists, start from it and check it against the code).
2. Every workspace `package.json`: dependencies decide most keys (table below).
3. Config files: framework config (`vite.config.*`, `next.config.*`, `app.json`/`app.config.*`), `drizzle.config.*`,
   `convex/`, `components.json`, `.oxlintrc.json`, `.oxfmtrc.json`, `biome.json(c)`, `eslint.config.*`,
   `.prettierrc*`, `lefthook.yml`, `.husky/`, `evlog.config.*`, `wrangler.*`, `vercel.json` / `vercel.ts`,
   `netlify.toml`.
4. Env: `.env.schema`, `.env.example`, `.env*` names only (never print values), and how code reads env
   (`process.env` directly or through a generated module).
5. Folder layout: compare with `stack-scaffold/references/layout.md`.

## 2. Detection table

| Found | Key and value |
|---|---|
| `@tanstack/react-start` | `web: tanstack-start` |
| `next` | `web: nextjs` |
| `expo` | `native: expo` |
| `convex` | `database.engine: convex`, `backend` includes `convex` |
| `hono` in a server app | `backend` includes `hono` |
| `@orpc/server` / `@trpc/server` | `api: orpc` / `trpc` |
| `drizzle-orm` + `pg`/`postgres`/`@neondatabase/serverless` | `orm: drizzle`, `database.engine: postgres` |
| `drizzle-orm` + `better-sqlite3`/`@libsql/client`/D1 binding | `orm: drizzle`, `database.engine: sqlite` |
| `@supabase/supabase-js` | check which parts are used: database, auth, storage (separately) |
| `better-auth` / `@clerk/*` / Supabase auth calls | `auth` |
| `zod` / `arktype` / `effect` (Schema) | `validation` (flag if more than one) |
| `effect` | `effect` |
| `varlock` | `env: varlock` |
| `@tanstack/react-query` / `@convex-dev/react-query` | `data-fetching` |
| `@tanstack/react-form` | `forms: tanstack-form` |
| `evlog` | `logging.lib: evlog` |
| `oxlint`+`oxfmt` / `@biomejs/biome` / `eslint`+`prettier` / `ultracite` | `tooling` (flag if more than one set) |
| `lefthook` / `husky` | `tooling.git-hooks` |
| `components.json` with a `@devrahimi-cn` registry, `tailwindcss` | `web-ui` |
| `heroui-native` / `react-native-unistyles` / `uniwind` | `native-ui` |
| `resend` / `@aws-sdk/client-ses` / `@aws-sdk/client-sesv2` | `email.provider` |
| `react-email` / `@react-email/*` | `email.templates: react-email` |
| R2 via `@aws-sdk/client-s3` or `aws4fetch` / `uploadthing` / Supabase storage / Convex storage | `storage.provider` |
| `ai` (+ `@ai-sdk/*`) | `ai.sdk: ai-sdk`; gateway if model strings like `"provider/model"` without provider packages |
| `vercel.json`/`vercel.ts`, `wrangler.*`, `netlify.toml` | `hosting` |

Anything not covered: record it under `off-list` with the value as found.

## 3. Findings

List, each with a suggested fix marked **optional**:

- **Missing**: things the conventions expect that aren't there (no env schema, no lint set, no `AGENTS.md`, no logging
  on server code, no `docs/`).
- **Conflicts**: more than one of something that should be single (validation libraries, lint sets, data-fetching
  approaches, package managers' lockfiles).
- **Risky patterns**: env read directly from `process.env`, secrets in client bundles, unvalidated server inputs,
  server errors passed through to the browser.
- **Layout**: differences from `layout.md` that matter. Don't suggest moving folders just for tidiness.

## 4. Record and recommend

1. Write `docs/stack.md` with `decisions` filled from the inventory, every found key under `detected`, and a
   `## Findings` section (see `stack-md.md`).
2. Show the person the inventory and findings in a short summary.
3. If they asked to add something (e.g. "add email"), decide that area with `evaluate.md`, then hand to its layer skill.
4. Each change is confirmed on its own. Never migrate an existing choice unless asked.
