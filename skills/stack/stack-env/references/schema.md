# Schemas, decorators, codegen

Everything here was checked against varlock.dev on 2026-12-02. Re-check decorators at run time:
<https://varlock.dev/reference/root-decorators/>, <https://varlock.dev/reference/item-decorators/>,
<https://varlock.dev/guides/monorepos/>.

## Layout

```
.env.schema                 # APP_ENV only (the environment flag)
apps/web/.env.schema        # what the web app's own code reads + imports of the packages it runs
apps/web/src/env.ts         # generated
packages/db/.env.schema     # DATABASE_URL, …
packages/db/src/env.ts      # generated
packages/auth/.env.schema   # auth secrets, …
```

A package that reads no env has no schema. Varlock resolves from the current directory and doesn't walk up, so each
schema says explicitly what it imports.

## Root schema

```env-spec
# @currentEnv=$APP_ENV
# ---

# Which environment's files load (.env.<APP_ENV>). Set per host by stack-deploy.
# @type=enum(development, preview, production, test) @public
APP_ENV=development
```

Varlock's docs advise against using `NODE_ENV` as the flag. `stack-deploy` may change the value line for a host (e.g.
`APP_ENV=fallback($VERCEL_ENV, development)` on Vercel, or a `remap($WORKERS_CI_BRANCH, …)` on Cloudflare Workers
Builds), following <https://varlock.dev/guides/environments/>. The host variable is declared as an optional item in
the root schema; if `pick=[APP_ENV]` doesn't bring it along, add it to every `pick` list. Confirm with
`pnpm exec varlock load` in an app folder.

## Package schema

```env-spec
# @currentEnv=$APP_ENV
# @import(../../.env.schema, pick=[APP_ENV])
# @defaultRequired=true @defaultSensitive=true
# @generateTsTypes(path=./src/env.ts, exposeEnv=local)
# ---

# Postgres connection string.
# @type=url(allowedProtocols=[postgres, postgresql])
# @example="postgres://postgres:postgres@localhost:5432/example-app"
DATABASE_URL=
```

- The import that provides the flag comes before any other import.
- `@defaultRequired=true` and `@defaultSensitive=true` are also Varlock's defaults when absent; writing them keeps
  the intent visible. (`varlock init` writes `@defaultRequired=infer @defaultSensitive=false`; replace that.)
- `path` points into the package's source folder; if an app's CLI didn't create `src/`, use the folder its code
  lives in.
- `exposeEnv=local` gives each package its own typed `ENV` in a `.ts` file (not `.d.ts`, it contains a runtime
  re-export). Code imports it relatively: `import { ENV } from "./env"` (or with the package's subpath import).

## App schema

```env-spec
# @currentEnv=$APP_ENV
# @import(../../.env.schema, pick=[APP_ENV])
# @import(../../packages/db/)
# @import(../../packages/auth/)
# @defaultRequired=true @defaultSensitive=true
# @generateTsTypes(path=./src/env.ts, exposeEnv=local)
# ---

# Public base URL of the web app.
# @type=url @public
APP_URL=http://localhost:3000
```

Import package **directories** (trailing `/`), not their `.env.schema` file, so their `.env.local` and env-specific
files load too. That keeps each value in one place. Use `pick=[…]` when the app needs only some of a package's items.
Imports flow one way; a cycle is an error.

After writing the schemas, run `pnpm exec varlock load` in each directory. If an imported package's own
`@currentEnv` or `@generateTsTypes` conflicts when imported, follow the monorepo guide's current advice.

## Item decorators (checked 2026-12-02)

| Decorator | Use |
|---|---|
| `@required` / `@optional` | Override the default; `@required=forEnv(production)` for per-env rules |
| `@sensitive` / `@public` | Secret vs safe to expose (`@public` = `@sensitive=false`) |
| `@type=url`, `url(allowedProtocols=[…])` | URLs, connection strings |
| `@type=enum(a, b)` | Fixed set |
| `@type=string(startsWith=sk_, minLength=…)` | Key formats |
| `@type=number(min=…, max=…)`, `boolean`, `port`, `email` | Others |
| `@example="…"` | Example value shown in errors and types |
| `@docs("…", https://…)` | Where to get the value (`@docsUrl` is deprecated) |

Inline form also works: `API_KEY= # @sensitive @type=string(startsWith=sk_)`.

## Files

| File | Commit? | Holds |
|---|---|---|
| `.env.schema` | yes | declarations, safe local defaults |
| `.env.<env>` (e.g. `.env.production`) | yes, if no secrets | non-secret values for that env |
| `.env.local`, `.env.<env>.local` | no | local values and secrets |
| `.env` | no | not recommended by Varlock; don't create it |
| `src/env.ts` (generated) | yes | types and `ENV` re-export, no values |

Precedence, lowest to highest: `.env.schema` < `.env` < `.env.local` < `.env.<currentEnv>` <
`.env.<currentEnv>.local` < variables already in the process (host env always wins).

`.gitignore`: `.env`, `.env.local`, `.env.*.local`. Don't ignore `.env.*` as a whole (it would hide `.env.schema`
and committed env files). `varlock init` only adds `!.env.schema` when needed; it doesn't add these rules.

## Codegen

`varlock codegen` writes the generated module; `varlock load` and `varlock run` also regenerate it unless the generator
sets `auto=false`. Commit the generated `src/env.ts` files: with `exposeEnv=local` they hold a runtime re-export that
other packages import, and a package's file is only written when its own schema loads, so an app build on a host would
otherwise import a file that doesn't exist. Check the file holds no values before committing.

Scripts:

```json
"env:generate": "varlock codegen"
```

per app/package with a schema, and `"env:generate": "turbo run env:generate"` at the root.

## Turborepo

Turborepo 2 runs tasks in strict env mode: a task only sees variables listed in `turbo.json`, and Turborepo doesn't
load `.env` files itself (checked 2026-12-02, <https://turborepo.dev/docs/crafting-your-repository/using-environment-variables>).

- Root `turbo.json`: `"globalEnv": ["APP_ENV"]`, plus any variable the root schema's `APP_ENV` value reads
  (`VERCEL_ENV`, `WORKERS_CI_BRANCH`, `CI`).
- Each app's `build` task lists the variables the host injects at build time in `env`, in a package-level
  `apps/<app>/turbo.json` (`"extends": ["//"]`), so they reach the build and change its cache key. Wildcards work
  (`"AUTH_*"`).
- `.env*` files are in the `build` task's `inputs` so a changed value invalidates the cache.

Local `dev` doesn't need these lists: Varlock reads the `.env*` files itself.

## Secret managers (optional)

Varlock plugins resolve values from 1Password, AWS, GCP, Azure, Vault, Infisical, Doppler, Bitwarden and others
(`# @plugin(@varlock/1password-plugin)` and a resolver in the item value). Only when the person asks; see
<https://varlock.dev/guides/plugins/>.
