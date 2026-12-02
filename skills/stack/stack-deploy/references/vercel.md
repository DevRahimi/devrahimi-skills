# Vercel

Default host. Facts checked 2026-12-02; re-check at run time: <https://vercel.com/docs/monorepos>,
<https://vercel.com/docs/cli/env>, <https://vercel.com/docs/project-configuration>.

CLI: `pnpm dlx vercel@latest <command>`. The person runs `vercel login` themselves.

## Projects in a monorepo

- One Vercel project per app, **Root Directory** set to the app folder (`apps/web`, `apps/server`).
- Link all at once from the repo root: `pnpm dlx vercel@latest link --repo`; add more later with `vercel link add`.
  For a single app: `vercel link --yes --project <name>` in its folder.
- Vercel skips building projects whose files and workspace dependencies didn't change (GitHub, pnpm workspaces,
  unique package names, explicit workspace dependencies). No ignored-build script needed. If a custom one is wanted,
  Vercel recommends `turbo query affected --base=$VERCEL_GIT_PREVIOUS_SHA --packages <name> --exit-code`.
- "Include files outside the root directory in the Build Step" is on by default; leave it on (workspace packages live
  outside the app folder).
- With Turborepo, Vercel's build command is `turbo build`, filtered by the root directory.

## Config file

Only if the app needs settings beyond the defaults (a custom build command for Convex, headers, redirects). One
config file per project. `vercel.json`, `vercel.toml` and `vercel.ts` are all supported; prefer `vercel.ts` for type
checking: `pnpm --filter <app> add -D @vercel/config`, then in `apps/<app>/vercel.ts`:

```ts
import type { VercelConfig } from "@vercel/config/v1";

export const config: VercelConfig = {
  // buildCommand, redirects (routes.redirect), headers, …
};
```

The export is named `config`, not default. Docs: <https://vercel.com/docs/project-configuration/vercel-ts>.

## TanStack Start

Uses Nitro's Vite plugin; then Vercel detects the "TanStack Start" preset (Fluid Compute by default).

```bash
pnpm --filter <web-app> add nitro
```

```ts
import { nitro } from "nitro/vite";
// plugins: [varlockVitePlugin(), tanstackStart(), nitro(), viteReact()]
```

Nitro's plugin is marked as under active development by TanStack. Docs:
<https://vercel.com/docs/frameworks/full-stack/tanstack-start>,
<https://tanstack.com/start/latest/docs/framework/react/guide/hosting>.

## Next.js

Zero configuration: <https://vercel.com/docs/frameworks/full-stack/nextjs>.

## Hono (`apps/server`)

Zero configuration: `export default app` from `src/index.ts` (also detected: `app.*`, `server.*`, at the root or in
`src/`). `serveStatic()` is ignored; static files go in `public/`. Run locally with `vercel dev`. Docs:
<https://vercel.com/docs/frameworks/backend/hono>. Check on a preview that workspace packages (TypeScript source)
bundle correctly.

## Env

Environment flag, in the root `.env.schema` (with `VERCEL_ENV` added to `globalEnv` in `turbo.json`):

```env-spec
# Set by Vercel; empty locally.
# @optional @public @type=enum(development, preview, production)
VERCEL_ENV=
# @type=enum(development, preview, production, test) @public
APP_ENV=fallback($VERCEL_ENV, development)
```

(from <https://varlock.dev/guides/environments/>, checked 2026-12-02)

Commands (CLI 64.6.0+, checked 2026-12-02), run in the linked app folder:

```bash
# pipe a value without printing it
APP_ENV=production pnpm exec varlock printenv KEY | pnpm dlx vercel@latest env add KEY --environment production --sensitive
APP_ENV=preview pnpm exec varlock printenv KEY | pnpm dlx vercel@latest env add KEY --environment preview --sensitive
# non-secret: --no-sensitive; overwrite: --force; one preview branch: --git-branch <branch>
pnpm dlx vercel@latest env ls
pnpm dlx vercel@latest env pull .env.development.local   # only if the person wants Vercel's dev values locally
```

Production and preview values default to sensitive; development to plain. Only preview variables can target a git
branch.

Varlock key (Next.js always; TanStack Start once `# @encryptInjectedEnv` is in the root decorators), one per
environment (<https://varlock.dev/guides/encrypted-deployments/>):

```bash
pnpm exec varlock generate-key --plain | pnpm dlx vercel@latest env add _VARLOCK_ENV_KEY --environment production --sensitive
pnpm exec varlock generate-key --plain | pnpm dlx vercel@latest env add _VARLOCK_ENV_KEY --environment preview --sensitive
```

Don't pass it through `vercel deploy --env`/`--build-env`; it must be a real project variable at build and runtime.

## Previews

With the Git integration, every pull request gets a preview URL. Database per preview:

| Provider | How | What it sets |
|---|---|---|
| Neon | Vercel Marketplace integration ("Neon Postgres", Vercel-managed, or "Neon", Neon-managed); tick **Preview** under "Create database branch for deployment" | A `preview/<git-branch>` branch per preview; `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED`, `PG*` vars, injected at deploy time (not shown in Vercel's env settings) |
| Supabase | Supabase branching + its Vercel integration (needs the GitHub integration) | Preview deployments point at the matching Supabase preview branch; add a wildcard for preview URLs to Supabase Auth's redirect allowlist |

Variables injected at deploy time still pass Varlock's validation (host env wins), but must be in the app's turbo
`build` `env` list. Migrations on preview branches: `stack-db`. Docs: <https://neon.com/docs/guides/vercel-overview>,
<https://supabase.com/docs/guides/deployment/branching/integrations>.
