# Monorepo layout

The default layout every `stack-*` skill uses. A project's real paths are in `layout` in `docs/stack.md`; this file is
what that block defaults to. Facts marked with a date were checked against official docs that day; re-check them at
run time.

## Tree

```
apps/
  web/        TanStack Start (or Next.js)                       when platforms has web
  server/     Hono                                              only when backend has hono
  native/     Expo                                              only when platforms has native
packages/
  backend/    Convex (convex/ folder)                           when backend has convex
  api/        oRPC/tRPC routers and context                     only when api is orpc or trpc
  auth/       auth configuration                                when auth runs in our code
  db/         Drizzle schema, migrations, drizzle.config.ts,    when orm is drizzle
              docker-compose.yml (local Postgres)
  ui/         shared UI (shadcn monorepo setup)                 when web-ui is registry, or apps share UI
  config/     tsconfig.base.json and other shared config        always
  schemas/    shared validation schemas                         only when stack-validation proposes it and the
                                                                person agrees (several apps share schemas)
docs/         stack.md, data-and-server.md, later docs
```

Root files: `README.md`, `AGENTS.md`, `CLAUDE.md`, and config only (`package.json`, `pnpm-workspace.yaml`,
`pnpm-lock.yaml`, `turbo.json`, `tsconfig.json`, `.gitignore`, `.env.schema`, lint/format config, `lefthook.yml`,
`skills-lock.json`). Everything written for people goes in `docs/`. App-level `AGENTS.md` files that official CLIs
write (Next.js, Expo) stay where the CLI put them.

## Package names and exports

- Every workspace package is named `@<project>/<folder>` (from `layout.scope`): `@example-app/web`,
  `@example-app/db`.
- All packages are `"private": true` and `"type": "module"`.
- Internal packages export **TypeScript source**, with no build step (Turborepo's "Just-in-Time" packages, checked
  2026-12-02, <https://turborepo.dev/docs/core-concepts/internal-packages>). The app's bundler compiles them.
- A dependency on another workspace package uses `"workspace:*"`.

Skeleton for a package (`packages/<name>/package.json`):

```json
{
  "name": "@example-app/db",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts" },
  "scripts": { "check-types": "tsc --noEmit" },
  "devDependencies": { "@example-app/config": "workspace:*", "typescript": "catalog:" }
}
```

and `tsconfig.json`: `{ "extends": "@example-app/config/tsconfig.base.json", "include": ["src"] }`. Add subpath
exports (`"./schema": "./src/schema/index.ts"`) instead of deep imports.

`packages/ui` follows shadcn's monorepo layout (checked 2026-12-02, <https://ui.shadcn.com/docs/monorepo>), set up by
`stack-ui-web`:

```json
"exports": {
  "./globals.css": "./src/styles/globals.css",
  "./components/*": "./src/components/*.tsx",
  "./lib/*": "./src/lib/*.ts",
  "./hooks/*": "./src/hooks/*.ts",
  "./postcss.config": "./postcss.config.mjs"
}
```

`packages/db` holds `drizzle.config.ts`, `docker-compose.yml`, `src/schema/`, `src/migrations/` (set up by
`stack-db`). `packages/backend` holds the `convex/` folder.

Source-only packages need a bundler in the consuming app. Vite, Next.js, Metro, Wrangler and Vercel's Hono build all
bundle. A Node server built with plain `tsc` and run with `node` can't import them; `stack-api` picks a bundling build
for `apps/server` when that's the case.

## pnpm (checked 2026-12-02, <https://pnpm.io/settings>, <https://pnpm.io/catalogs>)

- `pnpm-workspace.yaml` lists `apps/*` and `packages/*` and holds the **catalog** and pnpm settings. Since pnpm 11,
  `.npmrc` is read only for auth, registry, TLS and proxy settings; `nodeLinker` and other structure settings are read
  only from `pnpm-workspace.yaml`. So the project has no `.npmrc` unless it needs registry auth.
- `nodeLinker: isolated` is pnpm's default; the file states it so the Expo fallback is one edit away. Expo supports
  isolated installs from SDK 54; if an Expo app has problems, switch to `nodeLinker: hoisted`
  (<https://docs.expo.dev/guides/monorepos/>).
- Catalog: a dependency used by more than one workspace package goes in `catalog:` and is referenced as
  `"catalog:"`. Add with `pnpm --filter <pkg> add <dep> --save-catalog`. Ranges come from the install, never typed by
  hand. Expo pins some packages to its SDK (`react`, `react-native`, …); if those differ from the web app's, keep them
  in the native app or in a named catalog (`catalogs: { native: … }`, referenced as `"catalog:native"`).
- Install scripts: unapproved dependency build scripts fail the install (`ERR_PNPM_IGNORED_BUILDS`). Show the list to
  the person and approve the ones they accept with `pnpm approve-builds <pkg>…`, which records them under
  `allowBuilds`.
- `packageManager` in the root `package.json` is set to the pnpm version in use (`pnpm --version`); pnpm enforces it.

## Root scripts

| Script | Command | Added by |
|---|---|---|
| `dev`, `build`, `check-types`, `env:generate` | `turbo run <task>` | scaffold |
| `dev:<app>` | `turbo run dev --filter=@<project>/<app>` (one per app present) | scaffold |
| `db:generate`, `db:migrate`, `db:push`, `db:studio` | `pnpm --filter @<project>/db <script>` (only with a db package) | scaffold; the db package's scripts come from `stack-db` |
| `lint`, `format`, `check`, `fix` | Ultracite | `stack-tooling` |

`db:*` scripts forward with `pnpm --filter` rather than through turbo: they prompt (drizzle-kit asks before
destructive changes), and Turborepo only allows `interactive` on persistent tasks (checked 2026-12-02,
<https://turborepo.dev/docs/reference/configuration>). Lint and format run once from the root through Ultracite, so
there is no per-package lint task.

## Turborepo (checked 2026-12-02, <https://turborepo.dev/docs/reference/configuration>)

| Task | Settings |
|---|---|
| `build` | `dependsOn: ["^build"]`, `inputs: ["$TURBO_DEFAULT$", ".env*"]`, `outputs` for the app's build folder (`dist/**`, `.output/**`, `.next/**` minus `.next/cache/**`) |
| `check-types` | `dependsOn: ["^check-types"]`; each package runs `tsc --noEmit` |
| `dev` | `cache: false`, `persistent: true` |
| `env:generate` | `cache: false` |

- `$schema`: `https://turborepo.dev/schema.json`.
- Strict env mode is the default: tasks see only variables listed in `globalEnv` or a task's `env`. `APP_ENV` is
  global; variables the host injects at build time go in the app's own `apps/<app>/turbo.json`
  (`"extends": ["//"]`) under `tasks.build.env`. See `stack-env`.
- Framework prefixes (`VITE_*`, `NEXT_PUBLIC_*`, `EXPO_PUBLIC_*`) are added automatically by Turborepo's framework
  inference.

## TypeScript

- `packages/config/tsconfig.base.json`: strict, `moduleResolution: Bundler`, `noEmit`, `noUncheckedIndexedAccess`,
  `verbatimModuleSyntax`. Packages extend it. Apps keep the tsconfig their CLI wrote (it carries framework settings)
  and add `@<project>/config` only where it doesn't fight the framework.
- The root `tsconfig.json` only covers root config files written in TypeScript (`*.ts`, e.g. lint config). Turborepo
  recommends per-package tsconfigs and no project references.
- `--type-aware` linting turns on `strictNullChecks` where it isn't already (already on via `strict`).

## Env

One `.env.schema` per app or package that reads env, plus a root `.env.schema` holding only `APP_ENV`. Generated
`src/env.ts` per schema. Details in `stack-env`.
