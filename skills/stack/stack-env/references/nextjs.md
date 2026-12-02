# Next.js

Docs: <https://varlock.dev/integrations/nextjs/> (checked 2026-12-02).

## Setup

1. Install in the app: `pnpm --filter <web-app> add @varlock/nextjs-integration varlock` (`varlock` via the catalog).
2. Replace Next's env loader with Varlock's through a pnpm override in the **root** `pnpm-workspace.yaml` (pnpm 10+;
   overrides must be at the workspace root):

   ```yaml
   overrides:
     "@next/env": "npm:@varlock/nextjs-integration"
   ```

3. Wrap the config in `next.config.ts`:

   ```ts
   import { varlockNextConfigPlugin } from "@varlock/nextjs-integration/plugin";
   // export default varlockNextConfigPlugin()(nextConfig);
   ```

4. `pnpm install`, then `pnpm --filter <web-app> dev`. The output shows "loaded by varlock" when it works.

## What reaches the browser

- Non-sensitive items referenced through `ENV` are bundled for the client; sensitive ones never are.
- `process.env` still only exposes `NEXT_PUBLIC_*` to the client. Don't use it; use `ENV`.
- Exposure is decided by `@public` / `@sensitive`, not by prefix.

## Builds on serverless hosts

The integration freezes the resolved env into the build (`freezeIntoBundle: 'auto'` on Vercel, Netlify and Workers
Builds). That frozen env must be encrypted: the build **fails** without `_VARLOCK_ENV_KEY` (unless
`_VARLOCK_ALLOW_PLAINTEXT_FROZEN_ENV=1`, which you don't set). The key must be a real host env var at build and
runtime. Tell `stack-deploy`; it generates and sets one key per environment. See
<https://varlock.dev/guides/encrypted-deployments/>.

## Check

Dev and build logs show Varlock loading. A client component reading a sensitive item fails at build.
