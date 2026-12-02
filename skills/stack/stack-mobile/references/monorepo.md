# Expo in the pnpm monorepo

Sources to re-check at run time:

- Monorepos: https://docs.expo.dev/guides/monorepos/
- create-expo-app: https://docs.expo.dev/more/create-expo/
- Metro: https://docs.expo.dev/guides/customizing-metro/
- Autolinking: https://docs.expo.dev/modules/autolinking/
- pnpm catalogs: https://pnpm.io/catalogs

The current SDK when this was written was 58 (`expo` on npm, checked 2026-12-02). The SDK numbers below say when
each behaviour started.

## Create

1. From the repo root (the workspace already lists `apps/*` and `packages/*`):

   ```bash
   pnpm create expo-app@latest apps/native --template default --no-install --no-agents-md
   ```

   Options (checked 2026-12-02): `--template` (`default`, `blank`, `blank-typescript`, `tabs`, `bare-minimum`),
   `--example`, `--yes`, `--no-install`, `--no-agents-md`. The `default` template includes Expo Router and
   TypeScript. `--no-agents-md` stops it writing its own `AGENTS.md` and `.claude/settings.json` (the Expo skills
   plugin); propose Expo's skills through `stack-advisor` instead of installing them silently.
2. Remove what makes it a separate project, if present: `apps/native/pnpm-workspace.yaml` (create-expo-app writes one
   with `nodeLinker: hoisted` for pnpm projects), `pnpm-lock.yaml`, `.git`, `node_modules`.
3. `apps/native/package.json`: set `"name": "@example-app/native"` (from `layout.scope`), keep `"private": true`,
   keep the template's scripts (`start`, `android`, `ios`, `web`). Add `dev` (`expo start`) and `check-types`
   (`tsc --noEmit`) so Turborepo picks it up.
4. `tsconfig.json`: keep extending `expo/tsconfig.base`; add the shared packages' paths only if the project uses
   `paths` for workspace packages elsewhere.
5. Install from the root: `pnpm install`.

## Linker

- pnpm's default isolated linker works with Expo from **SDK 54** (checked 2026-12-02). The layout's root `.npmrc`
  (`node-linker=isolated`) stays.
- Some React Native libraries still break with isolated installs (build or resolution errors). Only after such a
  failure, switch the whole repo to hoisted in the root `pnpm-workspace.yaml`:

  ```yaml
  nodeLinker: hoisted
  ```

  Remove the conflicting `.npmrc` line, reinstall, and record the library that forced it in `docs/stack.md`.
  Revisit when that library is updated.

## Metro

- `expo/metro-config` configures monorepos automatically from **SDK 52**. A `metro.config.js` that sets
  `watchFolders`, `resolver.nodeModulesPaths`, `resolver.extraNodeModules` or `resolver.disableHierarchicalLookup` is
  outdated: remove those and run `pnpm expo start --clear` once.
- Wrappers, applied to the default config:

  | Native UI | `metro.config.js` export |
  |---|---|
  | `uniwind` or `heroui-native` | `withUniwindConfig(withVarlockMetroConfig(config), { cssEntryFile: "./global.css" })` (Uniwind must be the outermost wrapper) |
  | `unistyles` | `withUnistylesConfig(withVarlockMetroConfig(config))` (Unistyles wraps `resolveRequest`, so it goes last) |
  | none yet | `withVarlockMetroConfig(config)` |

  The exact option names belong to each library's docs (see `stack-ui-native` and [env.md](env.md)).

## Duplicates

- Not supported: two React Native versions in one monorepo; two React versions in one app. Two copies of a native
  module break builds.
- Check: `pnpm why --depth=10 react-native` (and `react`, and any native module that misbehaves).
- Autolinking resolution makes Metro resolve the same native module versions that the native build links. Enabled
  automatically for apps in monorepos from **SDK 55**; on SDK 54 set `"experiments": { "autolinkingModuleResolution":
  true }` in `app.json` (checked 2026-12-02).
- React versions: Expo's SDK expects a specific React and React Native. Add them with `pnpm expo install` in the app.
  If the default catalog's `react` differs from what Expo wants, give native a named catalog:

  ```yaml
  catalogs:
    native:
      react: <version Expo expects>
  ```

  and reference it as `"react": "catalog:native"` in `apps/native` and in any shared package used only by native.
  A shared package used by both apps declares `react` as a peer dependency, so each app supplies its own.

## Sharing

What to share and how:

| Package | Share with native? | Notes |
|---|---|---|
| Types (`packages/<name>` with only types) | Yes | `import type` only |
| Validation schemas (`decisions.validation`) | Yes | The same library version for web and native (catalog) |
| API client (`packages/api` client entry, oRPC/tRPC) | Yes, the client part | Never the router or server context; export the client from its own subpath |
| Convex (`packages/backend`) | Yes, generated `api` and types | Use Convex's React client in the app |
| `packages/db`, `packages/auth` server config | No | Server-only |
| `packages/ui` (web registry) | No | DOM components; native UI is `stack-ui-native`'s |

Steps for each shared package:

1. Add it to `apps/native/package.json`: `"@example-app/<name>": "workspace:*"`, then `pnpm install`.
2. Its `package.json` `exports` point at `.ts` source. Give server-only code its own subpath (e.g. `./server`) and
   never import that from the app.
3. Every module the package imports is declared in its own `package.json` (isolated installs don't hoist).
4. Import it in a screen and run the Check section of `SKILL.md`.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `Unable to resolve module <x>` from a shared package | `<x>` not declared in that package's `package.json` |
| `Invalid hook call` / two Reacts | Two React versions reach the app; check `pnpm why react` and the catalogs |
| Native build fails after adding a library under isolated installs | Library not compatible yet; see Linker |
| Stale resolution after config changes | `pnpm expo start --clear` |
