# Netlify

Facts checked 2026-12-02; re-check at run time:
<https://docs.netlify.com/build/frameworks/framework-setup-guides/tanstack-start/>,
<https://docs.netlify.com/build/configure-builds/monorepos/>, <https://cli.netlify.com/commands/env/>.

CLI: `pnpm dlx netlify-cli@latest <command>` (the binary is `netlify`). The person runs `netlify login` themselves.

## Projects in a monorepo

One Netlify site per app. In the site settings set **Package directory** to the app folder and leave Base directory
unset. CLI commands in a monorepo take `--filter <app>`.

## TanStack Start

```bash
pnpm --filter <web-app> add -D @netlify/vite-plugin-tanstack-start
```

Add `netlify()` from that package to the Vite plugins, and in `apps/web/netlify.toml`:

```toml
[build]
  command = "vite build"
  publish = "dist/client"
```

Needs netlify-cli 17.31+ for local runs.

## Next.js

Zero configuration: Netlify applies its OpenNext adapter automatically.
<https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/>.

## Hono (`apps/server`)

Created with the `netlify` template: entry `netlify/edge-functions/index.ts` using `handle(app)` from
`jsr:@hono/netlify`, deployed with `netlify deploy --prod`. Hono's docs cover Edge Functions only
(<https://hono.dev/docs/getting-started/netlify>); edge functions run on Deno, so check that the server's workspace
dependencies and Varlock work there before choosing this.

## Env

Contexts: `production`, `deploy-preview`, `branch-deploy`, `dev`, `branch:<name>`.

```bash
pnpm dlx netlify-cli@latest env:set KEY "$(APP_ENV=production pnpm exec varlock printenv KEY)" \
  --context production --secret --filter <app>
pnpm dlx netlify-cli@latest env:set KEY "$(APP_ENV=preview pnpm exec varlock printenv KEY)" \
  --context deploy-preview branch-deploy --secret --filter <app>
pnpm dlx netlify-cli@latest env:list --filter <app>
```

Non-secret values: drop `--secret`. Varlock key, one per context:

```bash
pnpm dlx netlify-cli@latest env:set _VARLOCK_ENV_KEY "$(pnpm exec varlock generate-key --plain)" --context production --secret
```

Environment flag: Netlify sets `CONTEXT` during builds. In the root `.env.schema` (with `CONTEXT` in `globalEnv`),
declare it and map it with Varlock's `remap()` (value, then match/result pairs, then a default; checked 2026-12-02,
<https://varlock.dev/reference/functions/>):

```env-spec
# Set by Netlify during builds; empty locally.
# @optional @public
CONTEXT=
# @type=enum(development, preview, production, test) @public
APP_ENV=remap($CONTEXT, "production", production, "deploy-preview", preview, "branch-deploy", preview, undefined, development)
```

This line was not run on Netlify; confirm on the first deploy preview that the build log shows `APP_ENV=preview`.

## Previews

Deploy previews are built for every pull request at `deploy-preview-<n>--<site>.netlify.app`; they use the
`deploy-preview` context's values.
