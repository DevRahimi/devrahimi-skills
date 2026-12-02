# Hono server, package CLIs, scripts, Convex

Docs: <https://varlock.dev/integrations/javascript/> (checked 2026-12-02).

## Hono / Node server (`apps/server`)

Two ways; pick one per app:

| Way | How | Gives |
|---|---|---|
| Auto-load (preferred) | `import "varlock/auto-load";` as the **first** import of the entry file (Node 22+) | Loaded `ENV`, console redaction of secrets, leak checks on responses |
| Wrap the command | `"start": "varlock run -- node dist/index.js"` | Env injected, output redacted when piped; no in-process `ENV` or redaction |

On Cloudflare Workers use `@varlock/cloudflare-integration` (`import "@varlock/cloudflare-integration/init"` in the
worker, and `varlock-wrangler dev|deploy|types` instead of `wrangler`); see
<https://varlock.dev/integrations/cloudflare/>.

On serverless hosts where the CLI can't run at boot, check Varlock's deployment guidance for the host before
choosing (it covers `varlock freeze` and encrypted injected env): <https://varlock.dev/guides/encrypted-deployments/>.
Hand the result to `stack-deploy`.

## CLI tools that run inside a package

Tools such as `drizzle-kit` or an auth CLI run with the package as the working directory and read env from their own
config file. Run them through Varlock so the package's schema loads:

```json
"db:generate": "varlock run -- drizzle-kit generate"
```

Inside the tool's config file, read the value from the package's generated `ENV` when the tool's loader supports it;
otherwise `process.env` is allowed there, because `varlock run` has already validated and injected it. Add a one-line
comment saying so.

## Scripts and tests

One-off scripts: `pnpm exec varlock run -- tsx scripts/<name>.ts`, or `import "varlock/auto-load"` at the top. Tests:
set `APP_ENV=test` in the test script so `.env.test` loads.

## Convex

Convex functions run on Convex's servers and read env the Convex way. Varlock doesn't run there. Declare the
variables in `convex/convex.config.ts` and read them from the typed `env` exported by `convex/_generated/server`,
which Convex recommends over `process.env` (checked 2026-12-02,
<https://docs.convex.dev/production/environment-variables>). Values are set per deployment with
`pnpm exec convex env set NAME 'value'` (`convex env --prod set …` for production); `stack-deploy` does that. In
`packages/backend`:

- a `.env.schema` documents and validates the variables locally (types, sensitivity), without `@generateTsTypes`
  unless Convex code can use it;
- `CONVEX_DEPLOYMENT` and the deployment URL written by `convex dev` go in the schema as items so apps that import
  `packages/backend/` get the URL.

Setting values on Convex deployments is listed for `stack-deploy`.
