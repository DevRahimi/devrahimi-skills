# Biome

One tool for lint and format, configured by Ultracite. Docs: <https://biomejs.dev/>,
<https://www.ultracite.ai/providers/biome>.

## Init

```bash
pnpm dlx ultracite init --linter biome --pm pnpm --integrations lefthook --type-aware --agents universal \
  --workspace-framework <path>=<preset> … --yes
```

## Files (checked 2026-12-02)

- `biome.jsonc` at the root, `extends` the Ultracite presets (`ultracite/biome/core` plus framework presets such as
  `ultracite/biome/react`, `ultracite/biome/next`).
- Workspace `biome.jsonc` files set `"root": false` and list the core and framework presets plus the root config in
  `extends`. When the root's `extends` changes, update the workspace configs.

## Turning a rule off

Under `linter.rules`, in the rule's group, after the presets. Say why in a comment:

```jsonc
"linter": {
  "rules": {
    // Nested ternaries are allowed in JSX class lists here. Recorded in docs/stack.md.
    "style": { "noNestedTernary": "off" }
  }
}
```

One line: `// biome-ignore lint/<group>/<rule>: <reason>`.

## ESLint-only rules

Biome can't load ESLint plugins. Convex's rules and Expo's ESLint rules are **skipped** under this set (Convex's docs
say to run them with Oxlint or ESLint instead, checked 2026-12-02, <https://docs.convex.dev/eslint>). Don't add ESLint
to run them. Record the skipped plugins in `docs/stack.md`. If those rules matter to the person, that is a reason to
revisit the set with `stack-advisor`.
