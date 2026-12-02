# ESLint + Prettier

ESLint for lint, Prettier for format (Ultracite also adds Stylelint for CSS files), configured by Ultracite. Use only
when `tooling.set` is `eslint-prettier`. Docs: <https://www.ultracite.ai/providers/eslint>.

## Init

```bash
pnpm dlx ultracite init --linter eslint --pm pnpm --integrations lefthook --type-aware --agents universal \
  --workspace-framework <path>=<preset> … --yes
```

## Files (checked 2026-12-02)

- `eslint.config.mjs` (flat config) spreading `ultracite/eslint/core` and framework presets.
- `prettier.config.mjs` spreading `ultracite/prettier`.
- A Stylelint config spreading `ultracite/stylelint`, for `.css`, `.scss`, `.less`.
- Workspace configs spread the root config before their framework presets.

## Turning a rule off

Add a config object after the presets in `eslint.config.mjs`, with a comment:

```js
// Server logs go through evlog. Recorded in docs/stack.md.
{ rules: { "no-console": "off" } },
```

One line: `// eslint-disable-next-line <rule> -- <reason>`.

## ESLint-only plugins

They load natively here. Convex: follow <https://docs.convex.dev/eslint> (scope its recommended rules to
`**/convex/**`). Expo: follow <https://docs.expo.dev/guides/using-eslint/>, but don't add Expo's Prettier setup; the
project already has one Prettier config from Ultracite. Add plugins to the root config, scoped by `files`, and install
them at the root with `pnpm add -D -w <plugin>`.
