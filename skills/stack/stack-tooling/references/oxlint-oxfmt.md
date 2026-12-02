# Oxlint + Oxfmt (default set)

Lint with Oxlint, format with Oxfmt, both configured by Ultracite. Docs: <https://oxc.rs/docs/guide/usage/linter.html>,
<https://oxc.rs/docs/guide/usage/formatter.html>, <https://www.ultracite.ai/providers/oxlint>.

## Init

```bash
pnpm dlx ultracite init --linter oxlint --pm pnpm --integrations lefthook --type-aware --agents universal \
  --workspace-framework <path>=<preset> … --yes
```

## Files (checked 2026-12-02)

- `oxlint.config.ts` at the root: `defineConfig` from `oxlint`, `extends` the Ultracite presets
  (`ultracite/oxlint/core` plus framework presets), `env` and `ignorePatterns` from core.
- `oxfmt.config.ts` at the root: `defineConfig` from `oxfmt`, spreading `ultracite/oxfmt`.
- Workspace configs repeat the root's `env` and `ignorePatterns` because Oxlint doesn't merge configs. Without
  `"type": "module"` in the workspace's `package.json`, the file is `oxlint.config.mts`. When the root's `env`,
  `ignorePatterns` or `settings` change, update the workspace configs too.

## Turning a rule off

Add it under `rules` in `oxlint.config.ts` (rules apply after `extends`, so they win), with a comment saying why:

```ts
rules: {
  // Server logs go through evlog's logger, which wraps console. Recorded in docs/stack.md.
  "no-console": "off",
},
```

One line: `// oxlint-disable-next-line <rule> -- <reason>`.

## Type-aware rules

`--type-aware` adds `oxlint-tsgolint` and sets `typeAware` in `oxlint.config.ts`, enabling rules such as
`no-floating-promises`. It also turns on `strictNullChecks` in tsconfig files. Keep it on; the rules it adds catch real
bugs in async server code.

## ESLint-only rules through JS plugins

Oxlint loads ESLint plugins through `jsPlugins`. The JS plugin API is **alpha** (checked 2026-12-02,
<https://oxc.rs/docs/guide/usage/linter/js-plugins.html>). Not supported yet: custom parsers (Vue, Svelte, Angular
files) and plugin rules that need type information. Re-check the status before relying on it.

| Plugin | When | How |
|---|---|---|
| Convex (`@convex-dev/eslint-plugin`) | `backend` has `convex` | Convex documents an Oxlint setup: <https://docs.convex.dev/linting/oxlint> |
| Expo (`eslint-plugin-expo`, the rules behind `eslint-config-expo`) | `native: expo` | Add via `jsPlugins` scoped to `apps/native`; test that it loads; skip if it doesn't |

Convex setup as documented (checked 2026-12-02), adapted to pnpm and the layout. Install in the root (where the
config lives): `pnpm add -D -w @convex-dev/eslint-plugin`. Then in `oxlint.config.ts` add:

```ts
import convexPlugin from "@convex-dev/eslint-plugin";
// inside defineConfig({ … })
jsPlugins: ["@convex-dev/eslint-plugin"],
ignorePatterns: [...core.ignorePatterns, "**/convex/_generated/**"],
overrides: [
  { files: ["**/convex/**/*.ts"], rules: convexPlugin.configs.recommended[0].rules },
],
```

Check the exact shape against Convex's page at run time. Convex notes Oxlint doesn't share type information with
plugins, so `explicit-table-ids` can't fill in table names and a few rules are less precise.

If a plugin fails to load, remove it, tell the person, and record it as skipped in `docs/stack.md`. Never add ESLint to
run it.

## Check

`pnpm lint` exits 0. `pnpm exec oxlint --print-config` (or the config file) shows the plugin's rules active for
`convex/` files when Convex is used.
