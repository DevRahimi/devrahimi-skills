# Cloudflare Workers

Facts checked 2026-12-02; re-check at run time:
<https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/>,
<https://developers.cloudflare.com/workers/configuration/secrets/>,
<https://developers.cloudflare.com/workers/ci-cd/builds/configuration/>.

CLI: `wrangler` as a dev dependency of each Worker app (`pnpm --filter <app> add -D wrangler`), run with
`pnpm exec`. The person runs `pnpm exec wrangler login` themselves.

## TanStack Start

```bash
pnpm --filter <web-app> add -D @cloudflare/vite-plugin wrangler
```

- Remove `nitro()` if present. Add `cloudflare({ viteEnvironment: { name: "ssr" } })` **before** `tanstackStart()`.
  With Varlock, use `@varlock/cloudflare-integration` as `stack-env`'s vite reference says.
- `apps/web/wrangler.jsonc`:

  ```jsonc
  {
    "$schema": "node_modules/wrangler/config-schema.json",
    "name": "example-app-web",
    "compatibility_date": "<today>",
    "compatibility_flags": ["nodejs_compat"],
    "main": "@tanstack/react-start/server-entry",
    "observability": { "enabled": true }
  }
  ```

- Scripts: `"deploy": "pnpm build && varlock-wrangler deploy"` (plain `wrangler deploy` without Varlock),
  `"cf-typegen": "wrangler types"`, `"preview": "vite preview"`.
- Bindings (R2, D1, KV) are read with `import { env } from "cloudflare:workers"`.
- Prerendering in CI needs `CLOUDFLARE_INCLUDE_PROCESS_ENV=true`.

## Next.js (OpenNext)

Next.js runs on Workers through `@opennextjs/cloudflare`: `wrangler.jsonc` with `"main": ".open-next/worker.js"`,
assets in `.open-next/assets`, `nodejs_compat`; `open-next.config.ts`; scripts `opennextjs-cloudflare build` then
`deploy`/`preview`/`upload`; `initOpenNextCloudflareForDev()` in `next.config.ts`. Follow
<https://opennext.js.org/cloudflare/get-started>, and check Varlock's docs for using its Next.js integration there.

## Hono (`apps/server`)

Created with the `cloudflare-workers` template. Deploy with `wrangler deploy` (or `varlock-wrangler deploy`); type
bindings with `new Hono<{ Bindings: Bindings }>()`. With Varlock: `import "@varlock/cloudflare-integration/init"` in
the worker. Docs: <https://hono.dev/docs/getting-started/cloudflare-workers>.

## Env

- With Varlock: `varlock-wrangler deploy` resolves the schema and uploads non-sensitive items as vars and the env as
  a secret, generating its own key. No `_VARLOCK_ENV_KEY` to set. Don't keep `.dev.vars` files.
- Without Varlock's wrangler wrapper: non-secrets in `vars` in `wrangler.jsonc`; secrets with
  `pnpm exec wrangler secret put KEY` (piped input works) or `wrangler secret bulk <file>` (JSON or `.env`, up to 100
  per run). Declare required secrets with `"secrets": { "required": ["KEY"] }`.

Environment flag, in the root `.env.schema` (with `WORKERS_CI_BRANCH` in `globalEnv`):

```env-spec
# Branch name during Workers Builds; empty otherwise.
# @optional @public
WORKERS_CI_BRANCH=
# @type=enum(development, preview, production, test) @public
APP_ENV=remap($WORKERS_CI_BRANCH, "main", production, regex(".*"), preview, undefined, development)
```

(from <https://varlock.dev/guides/environments/>; use the production branch's real name.)

## Workers Builds (git) and previews

- Connect the repo in the dashboard; set **Root directory** to the app folder; the Worker name must match `name` in
  `wrangler.jsonc`.
- Deploy command: `pnpm exec varlock-wrangler deploy` (default is `npx wrangler deploy`; change it to the pnpm form).
- Non-production branches run a preview command (default `npx wrangler preview`) and get a preview URL, which can be
  posted on the pull request. Alternative: `wrangler versions upload`.
- Build variables are not available at runtime and runtime variables are not available to the build. Since
  `varlock-wrangler deploy` resolves values at deploy time, the values it needs go in the **build** variables and
  secrets of Workers Builds. Check this against Varlock's Cloudflare page at run time.
