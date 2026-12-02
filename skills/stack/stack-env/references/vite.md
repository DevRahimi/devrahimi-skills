# TanStack Start and other Vite apps

Docs: <https://varlock.dev/integrations/vite/>, <https://varlock.dev/integrations/tanstack-start/> (checked
2026-12-02). TanStack Start has no dedicated package; it uses the Vite plugin.

## Setup

```bash
pnpm --filter <web-app> add @varlock/vite-integration varlock
```

(`varlock` through the catalog, `catalog:`.) In `vite.config.ts`, add the plugin **before** `tanstackStart()`:

```ts
import { varlockVitePlugin } from "@varlock/vite-integration";
// plugins: [varlockVitePlugin(), tanstackStart(), …]
```

The plugin ignores Vite's `envDir`. If the schema isn't in the app folder, set `"varlock": { "loadPath": "…" }` in the
app's `package.json`.

## What reaches the browser

- Every **non-sensitive** item the client code references through `ENV` is inlined into the client bundle.
- **Sensitive** items are never inlined; reading one in client code fails.
- `import.meta.env` still only gets Vite's `VITE_*` variables. Don't use it; use `ENV`.
- Exposure is decided by `@public` / `@sensitive`, not by prefix. (`@defaultSensitive=inferFromPrefix('VITE_')`
  restores the prefix rule; don't use it in new projects.)

Server functions and server routes read secrets from `ENV` as usual; keep those reads in server-only modules.

## Builds on serverless hosts

Vercel and Netlify don't let Varlock run at boot, so the resolved env is injected into the server build. By default
that blob is **plaintext**. To encrypt it, add `# @encryptInjectedEnv` (or `=forEnv(production)`) to the root
decorators and set `_VARLOCK_ENV_KEY` on the host at build and runtime (`stack-deploy` does that; separate keys for
preview and production). See <https://varlock.dev/guides/encrypted-deployments/>.

## Cloudflare Workers target

When `hosting.web` is `cloudflare`, use `@varlock/cloudflare-integration` instead of `@varlock/vite-integration`:
`import { varlockCloudflareVitePlugin } from "@varlock/cloudflare-integration"`. On 2026-12-02 Varlock's page was
inconsistent about whether it replaces Cloudflare's `cloudflare()` plugin or sits next to it (the prose says replace,
the example keeps both); read the page at run time and follow its example. The TanStack Start page shows
`varlockCloudflareVitePlugin({ viteEnvironment: { name: "ssr" } })`.

- Deploy with `varlock-wrangler deploy` instead of `wrangler deploy`. It uploads non-sensitive items as vars and the
  env blob as a secret, generating the encryption key itself.
- Requires the `nodejs_compat` compatibility flag.
- Delete `.dev.vars` files; they conflict with the plugin.

Docs: <https://varlock.dev/integrations/cloudflare/>.

## Check

`pnpm --filter <web-app> dev` prints Varlock's load output. After `pnpm build`, `pnpm exec varlock scan` finds no
sensitive value in the client output.
