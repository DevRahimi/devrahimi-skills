# Design tokens shared by web and native

Use this only when the person wants web and native to look the same. It shares **values** (colors, radii, spacing,
font sizes), not components: web components stay DOM, native components stay React Native.

## Shape

```
packages/tokens/            # "@example-app/tokens"; add to layout.packages with approval
  src/tokens.ts             # the only place values are written
  src/build.ts              # small script that writes the generated files
  generated/web.css         # :root / .dark custom properties for the web app
  generated/native.css      # Uniwind / HeroUI Native theme layer (when native-ui uses CSS)
```

`src/tokens.ts` is plain data:

```ts
export const color = {
  light: { background: "#ffffff", foreground: "#111111", primary: "#3355ff" },
  dark: { background: "#111111", foreground: "#f5f5f5", primary: "#7f95ff" },
} as const;
export const radius = { sm: 4, md: 8, lg: 12 } as const;   // numbers; px on web, points on native
export const space = { 1: 4, 2: 8, 3: 12, 4: 16 } as const;
```

Hex or `rgb()` colors are safest across both platforms; check that the native library accepts any other color format
before using it.

## Per consumer

| Consumer | How it reads tokens |
|---|---|
| Web, `registry` | `generated/web.css` imported in `packages/ui/src/styles/globals.css`, defining the registry's semantic names (`--background`, `--primary`, …) on `:root` and `.dark` |
| Web, `tailwind` / `bespoke` | `generated/web.css` imported in the app's main stylesheet |
| Native, `uniwind` / `heroui-native` | `generated/native.css` imported in `global.css`, written as `@layer theme { :root { @variant light {…} @variant dark {…} } }` with the variable names the library expects |
| Native, `unistyles` | Import `color`, `radius`, `space` from `@example-app/tokens` in `unistyles.ts` and build the `light` and `dark` themes from them |

## Rules

- Values change only in `src/tokens.ts`; generated files are rebuilt by a `tokens:build` script (wired into Turborepo
  so `dev` and `build` run it first) and never edited by hand.
- Semantic names (`background`, `primary`, `border`) rather than raw palette names in consumers.
- The package has no dependencies on React, React Native or any UI library.
- Exports: `"."` → `src/tokens.ts`, `"./web.css"` and `"./native.css"` → the generated files.
