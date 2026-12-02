# Creating apps with official CLIs

Commands and flags checked 2026-12-02 against each CLI's `--help` and docs. CLIs change often: run the `--help`
command in the table first and adjust. Never answer a CLI prompt by guessing; if a flag is gone, find its replacement
in `--help`.

Create each app straight into its folder from the repo root, after the root files exist.

## Web: TanStack Start (`web: tanstack-start`)

`pnpm create @tanstack/start` is deprecated in favour of `@tanstack/cli` (<https://tanstack.com/start/latest/docs/framework/react/quick-start>).

```bash
pnpm dlx @tanstack/cli@latest create --help
pnpm dlx @tanstack/cli@latest create web --target-dir apps/web --framework React --package-manager pnpm \
  --no-toolchain --no-git --no-install --no-examples --no-intent --deployment <host> -y
```

| Flag | Why |
|---|---|
| `--no-toolchain` | Lint/format comes from `stack-tooling` (Ultracite), not the template's Biome/ESLint |
| `--no-git`, `--no-install` | The repo root owns git and the single install |
| `--no-intent` | Don't install agent skills silently; skills are proposed by `stack-advisor` |
| `--deployment <host>` | `vercel`, `cloudflare` or `netlify` from `hosting.web`; `stack-deploy` checks what it added |
| `--blank` | Only for `web-ui.approach: bespoke`: no Tailwind (Tailwind is otherwise always on), but also no devtools or tests |

## Web: Next.js (`web: nextjs`)

```bash
pnpm create next-app@latest --help
pnpm create next-app@latest apps/web --ts --app --src-dir --import-alias "@/*" --no-linter --use-pnpm \
  --skip-install --disable-git --yes
```

Add `--tailwind` unless `web-ui.approach` is `bespoke` (then `--no-tailwind`). Turbopack is the default bundler.
`--no-linter` is in the docs but not in `--help`; if it is rejected, remove the linter config the CLI wrote before
`stack-tooling` runs. Source: <https://nextjs.org/docs/app/api-reference/cli/create-next-app>.

## Native: Expo (`platforms` has `native`)

```bash
pnpm create expo-app@latest --help
pnpm create expo-app@latest apps/native --template default --no-install --yes
```

The package manager follows the command used. Expo configures Metro for monorepos automatically (SDK 52+) and
supports pnpm's isolated installs from SDK 54. Source: <https://docs.expo.dev/guides/monorepos/>. The native UI and
the rest of the app setup come from `stack-mobile` and `stack-ui-native`.

## Server: Hono (`backend` has `hono`)

```bash
pnpm create hono@latest --help
pnpm create hono@latest apps/server --template <template> --pm pnpm --install
```

| `hosting.server` | `--template` |
|---|---|
| `vercel` | `vercel` |
| `cloudflare` | `cloudflare-workers` |
| `netlify` | `netlify` |
| not set | `nodejs` |

There is no `--no-install`; without `--install` it prompts and fails in a non-interactive shell. The install writes a
`pnpm-lock.yaml`, and the `nodejs` template ships its own `pnpm-workspace.yaml`: delete both plus `node_modules` in
`apps/server` afterwards. Source: <https://hono.dev/docs/getting-started/basic>.

## Backend: Convex (`backend` has `convex`)

Convex lives in its own package, `packages/backend`, with the `convex/` folder inside.

1. Create `packages/backend/package.json` from the package skeleton in [layout.md](layout.md) with scripts
   `"dev": "convex dev"` and `"setup": "convex dev --until-success"`, and no `exports` until apps import it.
2. `pnpm --filter @<project>/backend add convex --save-catalog`
3. Ask the person: a **cloud** dev deployment (they log in; run `pnpm --filter @<project>/backend exec convex dev
   --once --configure new` in their terminal) or a **local** deployment (no account). In a non-interactive shell with
   no deployment and no `CONVEX_DEPLOY_KEY`, the CLI provisions a local deployment by itself
   (<https://docs.convex.dev/cli/agent-mode>, checked 2026-12-02); `CONVEX_AGENT_MODE=anonymous` forces it.
4. `pnpm --filter @<project>/backend exec convex dev --once` creates `convex/`, `convex/_generated/` and writes the
   deployment URL to `packages/backend/.env.local`.

Schema, functions and auth wiring come from `stack-db`, `stack-auth` and `stack-api`.

## After each CLI

1. Delete what the CLI made for a standalone repo: a nested `.git`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`,
   `node_modules`, `.npmrc`, and lint/format config (`biome.json`, `eslint.config.*`, `.prettierrc*`).
2. In the app's `package.json`: `"name": "@<project>/<folder>"`, `"private": true`; keep `dev` and `build`; add
   `"check-types": "tsc --noEmit"` if missing; remove lint/format scripts (`stack-tooling` owns them).
3. Move dependencies that another workspace package also uses into the catalog (`"catalog:"`), except Expo's
   SDK-pinned ones (see the pnpm section of [layout.md](layout.md)).
4. Keep the app's own tsconfig and its `.gitignore` entries; merge anything root-level into the root `.gitignore`.
5. Don't run `pnpm install` per app; one install from the root after all apps exist.
