# docs/stack.md vocabulary (schema 1)

The allowed keys and values for the YAML block of `docs/stack.md`. Every `stack-*` skill reads and writes these
spellings exactly. A value not listed here is allowed only when it is also listed under `off-list`.

Special values, valid for any decision:

| Value | Meaning |
|---|---|
| `not-needed` | Deliberately ruled out. Don't suggest it again unless the person raises it. |
| *(key absent)* | Hasn't come up yet. |
| *(key listed in `deferred`)* | Needed later, not decided yet. Skills ask before touching it. |

## Top level

| Key | Type | Values |
|---|---|---|
| `schema` | number | `1` |
| `project.name` | string | package-safe name, e.g. `example-app` |
| `project.tier` | enum | `poc` (proof of concept) · `product` |
| `project.platforms` | list | `web` · `native` (one or both) |
| `project.created` | date | `YYYY-MM-DD` |
| `layout.scope` | string | npm scope for workspace packages, e.g. `"@example-app"` |
| `layout.apps` | map | `web` · `server` · `native` → path |
| `layout.packages` | map | `backend` · `api` · `auth` · `db` · `ui` · `config` · `schemas` (and any others the project adds) → path |
| `deferred` | list | decision keys |
| `detected` | list | decision keys found in an existing project rather than chosen |
| `off-list` | list | decision keys whose value is outside this vocabulary |

## decisions

| Key | Shape | Values |
|---|---|---|
| `package-manager` | value | `pnpm` |
| `monorepo` | value | `turborepo` |
| `hosting` | map | `web`: `vercel` · `cloudflare` · `netlify` — `server`: `vercel` · `cloudflare` · `netlify` (only when `backend` has `hono`) — `native`: `eas` · `local-builds` |
| `web` | value | `tanstack-start` · `nextjs` |
| `backend` | list | `convex` · `framework-routes` · `hono` |
| `api` | value | `none` · `orpc` · `trpc` |
| `database` | map | `engine`: `convex` · `postgres` · `sqlite` — `local`: `docker` · `file` · `convex-dev` — `production`: `convex-cloud` · `neon` · `supabase` · `turso` · `d1` |
| `orm` | value | `drizzle` · `none` |
| `auth` | value | `better-auth` · `clerk` · `supabase-auth` |
| `validation` | value | `zod` · `arktype` · `effect-schema` |
| `env` | value | `varlock` |
| `tooling` | map | `set`: `oxlint-oxfmt` · `biome` · `eslint-prettier` — `via`: `ultracite` · `none` — `git-hooks`: `lefthook` · `none` |
| `logging` | map | `lib`: `evlog` — `drain`: `none` · `axiom` · `sentry` · `posthog` · `better-stack` · `otlp` |
| `data-fetching` | value | `tanstack-query` · `convex` · `convex-tanstack-query` |
| `forms` | value | `tanstack-form` |
| `web-ui` | map | `approach`: `registry` · `tailwind` · `bespoke` — `registry`: `"@devrahimi-cn"` — `css`: `tailwind` · `css-modules` · `plain-css` |
| `native` | value | `expo` |
| `native-ui` | value | `heroui-native` · `unistyles` · `uniwind` |
| `email` | map | `provider`: `resend` · `ses` — `templates`: `react-email` · `none` |
| `storage` | map | `provider`: `r2` · `uploadthing` · `supabase-storage` · `convex-storage` |
| `ai` | map | `sdk`: `ai-sdk` — `access`: `gateway` · `direct` |
| `effect` | map | `scope`: `server` · `full` |

### Shape notes

- A decision whose whole answer is `not-needed` is written as a plain value: `email: not-needed`.
- `backend` is a list because combinations are valid: `[framework-routes]`, `[convex]`, `[framework-routes, hono]`.
- `database.local` is omitted when the production engine is the only one (rare).
- `web-ui.registry` is present only when `approach: registry`. `web-ui.css` is required when `approach: bespoke`.
- `hosting.server` is present only when `backend` includes `hono`. Convex hosts its own backend.
- `native-ui` is present only when `native` is `expo`.

## Which skill owns which key

| Keys | Skill |
|---|---|
| `project`, `layout`, `package-manager`, `monorepo` | `stack-scaffold` |
| `tooling` | `stack-tooling` |
| `env` | `stack-env` |
| `database`, `orm` | `stack-db` |
| `auth` | `stack-auth` |
| `backend`, `api` | `stack-api` |
| `data-fetching`, `forms` | `stack-data` |
| `validation` | `stack-validation` |
| `effect` | `stack-effect` |
| `logging` | `stack-logging` |
| `web`, `web-ui` | `stack-ui-web` (framework app itself created by `stack-scaffold`) |
| `native`, `native-ui` | `stack-mobile`, `stack-ui-native` |
| `email` | `stack-email` |
| `storage` | `stack-storage` |
| `ai` | `stack-ai` |
| `hosting` | `stack-deploy` |

`stack-advisor` may write any key, after the person agrees.
