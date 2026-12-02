---
name: stack-deploy
description: Sets up hosting for a pnpm/Turborepo monorepo - Vercel (default), Cloudflare Workers or Netlify for the web app and any Hono server, Convex production and preview deploys, and EAS or local builds for an Expo app - including linking each app, per-host build settings, pushing env values from the Varlock schemas to the host, and preview deployments (optionally with a database branch per preview). Use when deploying a project for the first time, adding a host or a preview setup, moving env values to a host, or when a deployment fails on build settings or missing env.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Deploy

Links each app to its host, sets the host's build settings, puts env values on the host from the Varlock schemas,
and turns on preview deployments. It owns the key `hosting`. Which variables exist and which are secret comes from
`stack-env`; database branching details come from `stack-db`; the app code itself from the other layer skills.

| Reference | Use |
|---|---|
| [vercel.md](references/vercel.md) | Vercel: TanStack Start, Next.js, Hono; monorepo projects; `vercel env`; previews, Neon/Supabase branches |
| [cloudflare.md](references/cloudflare.md) | Cloudflare Workers: TanStack Start, Next.js (OpenNext), Hono; secrets; Workers Builds |
| [netlify.md](references/netlify.md) | Netlify: TanStack Start, Next.js, Hono; `netlify env`; deploy previews |
| [convex.md](references/convex.md) | Convex production and preview deploys from the web app's build |
| [native.md](references/native.md) | Expo: EAS Build/Submit or local release builds |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.hosting` (`web`, `server`, `native`), `layout`,
   `decisions.web`, `decisions.backend`, `decisions.database`, `decisions.env`.
2. `hosting` missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison
   method). An app with no `hosting` entry → ask before deploying it. `not-needed` → confirm with the person.
3. Check the current official docs for each host before writing config (URLs in each reference). Build presets,
   adapters and CLI flags change often.
4. The person needs an account on each host and must log in themselves (`vercel login`, `wrangler login`,
   `netlify login`, `eas login`, Convex dashboard). Never ask for passwords; deploy keys and tokens go straight into
   the host's env settings, not into the chat or the repo.
5. Run the host CLI with `pnpm dlx <cli>@latest` (or `pnpm exec` when the project depends on it). Never install CLIs
   globally without asking.

## Steps

1. **List what deploys where**, from `hosting` and `layout`:

   | Piece | Host from | Reference |
   |---|---|---|
   | `apps/web` | `hosting.web` | host reference |
   | `apps/server` (Hono) | `hosting.server` | host reference, Hono section |
   | `packages/backend` (Convex) | Convex itself, deployed from the web app's build | [convex.md](references/convex.md) |
   | `apps/native` | `hosting.native` (`eas` or `local-builds`) | [native.md](references/native.md) |

2. **Per-app build wiring.** Follow the host reference for the app's framework (e.g. Nitro for TanStack Start on
   Vercel, the Cloudflare Vite plugin on Workers). If the app was created with `--deployment <host>`, check what the
   CLI added against the reference instead of adding it twice.
3. **Link each app as its own project** on the host, with the app folder as the root directory. One host project per
   deployable app.
4. **Environment flag.** Set the root `.env.schema`'s `APP_ENV` value line for the host so production and previews
   load the right files (each host reference gives the lines). Add the host variable it reads to `globalEnv` in
   `turbo.json`, and run `pnpm exec varlock load` in an app folder to confirm the flag resolves.
5. **Env values to the host.** For each app, get its items and their sensitivity from Varlock
   (`pnpm exec varlock load --agent` in the app folder, which redacts secrets). Then for each environment
   (production, preview):
   - The person puts the values for that environment in `.env.production.local` / `.env.preview.local` next to the
     schema that declares them (gitignored), or gives them to the host directly.
   - Pipe each value to the host CLI without printing it, from the app folder:
     `APP_ENV=production pnpm exec varlock printenv <KEY> | <host env add command>` (exact command per host).
   - Mark sensitive items as secret/sensitive on the host.
   - Add the variables the build reads to the app's `turbo.json` build `env` list (strict env mode).
6. **Varlock key.** If the app's integration freezes or injects env into the build (Next.js always; TanStack Start
   with `@encryptInjectedEnv`, which you turn on for Vercel and Netlify), generate one `_VARLOCK_ENV_KEY` per
   environment and set it on the host as a secret, available at build and runtime. Cloudflare's `varlock-wrangler`
   makes its own.
7. **Convex**, when used: production and preview deploy keys on the web host, build command that deploys Convex
   first ([convex.md](references/convex.md)), and Convex's own env values per deployment.
8. **Previews.** Connect the git repo so each pull request gets a preview deployment. Offer a database branch per
   preview where the provider supports it (Neon, Supabase on Vercel); hand the database side to `stack-db`.
9. **Native**: EAS or local builds per [native.md](references/native.md).
10. **First deploy**: a preview deployment first, check it (see Check), then production when the person says so.

## Rules

- One host project per deployable app, rooted at the app's folder. The monorepo is never deployed as one project.
- Values live on the host and in gitignored local files, never in the repo or in the chat. Set secrets by piping,
  so they don't show up in logs.
- Separate values and keys for preview and production.
- A new env var means: schema (`stack-env`) → turbo `env` list (if the build reads it) → host, for every environment,
  in the same change.
- Production deploys only when the person asks. Previews are fine to run for checking.
- Host config in a file in the app folder (`vercel.ts`, `wrangler.jsonc`, `netlify.toml`, `eas.json`), not only in a
  dashboard, so it is reviewed with the code. Note any dashboard-only setting in `docs/stack.md`.

## Check

| Check | Passing looks like |
|---|---|
| `pnpm build` locally with `APP_ENV=production` and production-like values | builds |
| Preview deployment of each app | build log shows Varlock loading with no missing items; the URL answers; a page that reads the database or a server function works |
| Secrets in the client | `pnpm exec varlock scan` on the build output finds nothing; the host's env list shows secrets marked sensitive |
| Convex (when used) | the preview deploy created or updated a Convex preview deployment; production deploy key only on production |
| Native (when used) | a `preview` profile build installs and opens on a device or simulator |

Fix failures before reporting done. A failure that needs the person (login, payment method, domain DNS) is reported
with the exact step they need to take.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.hosting` (`web`, `server`, `native` as used).
- Section `## Hosting`: where each app is deployed, its project name on the host, how env reaches it, previews and
  database branches, any dashboard-only settings. Cost notes from `stack-advisor` stay with their dates.
- Section `## Env` (from `stack-env`): add how each host gets its values.
- A dated line under `## Changes`, e.g. `- 2026-12-02: web deployed to Vercel with previews by stack-deploy.`
