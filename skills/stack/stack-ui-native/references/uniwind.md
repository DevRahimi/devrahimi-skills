# Uniwind (`native-ui: uniwind`)

Tailwind CSS v4 `className` support for React Native components. No component set: you build components with
React Native primitives and classes. Also the base for HeroUI Native.

Sources to re-check at run time:

- Quick start: https://docs.uniwind.dev/quickstart
- Theming: https://docs.uniwind.dev/theming/basics and https://docs.uniwind.dev/theming/custom-themes
- Monorepos: https://docs.uniwind.dev/monorepos

## Facts (checked 2026-12-02)

| Item | Value |
|---|---|
| Packages | `uniwind`, `tailwindcss` (Tailwind 4 only) |
| CSS entry | `global.css` with `@import "tailwindcss";` then `@import "uniwind";` |
| Where to import it | In the root component (with Expo Router: `app/_layout.tsx`), **not** in the file that registers the root component (`index.ts`) |
| Metro | `withUniwindConfig(config, { cssEntryFile, dtsFile? })` from `uniwind/metro`; must be the **outermost** wrapper |
| Types | `dtsFile` is generated when Metro runs (default: project root); start Metro once to clear TypeScript errors |
| Class scanning | Starts at the CSS entry's folder; add `@source` for other folders and workspace packages |
| Themes | `light` and `dark` registered automatically; `Uniwind.setTheme("light" \| "dark" \| "system")`; `system` follows the device; `useUniwind()` reads the current theme and re-renders on change |
| Custom themes | Same variable names in every theme under `@layer theme { :root { @variant <name> {…} } }`, registered with `extraThemes: ["<name>"]` in `withUniwindConfig` |

## Steps

1. In `apps/native`: `pnpm expo install uniwind tailwindcss`. Put `tailwindcss` in the catalog if web uses it too.
2. `apps/native/global.css`:

   ```css
   @import "tailwindcss";
   @import "uniwind";

   @source "../../packages/<shared-package>";   /* only for workspace packages with classNames */

   @layer theme {
     :root {
       @variant light { --color-background: #ffffff; --color-foreground: #111111; }
       @variant dark  { --color-background: #111111; --color-foreground: #f5f5f5; }
     }
   }
   ```

3. `metro.config.js`:

   ```js
   const { getDefaultConfig } = require("expo/metro-config");
   const { withUniwindConfig } = require("uniwind/metro");
   const { withVarlockMetroConfig } = require("@varlock/expo-integration/metro-config");

   const config = getDefaultConfig(__dirname);
   module.exports = withUniwindConfig(withVarlockMetroConfig(config), {
     cssEntryFile: "./global.css",
     dtsFile: "./uniwind-types.d.ts",
   });
   ```

   Add the `dtsFile` to `tsconfig.json` `include` if it sits outside the included folders.
4. `app/_layout.tsx`: `import "../global.css";` at the top.
5. `pnpm expo start --clear`, then `pnpm check-types`.
6. Dark mode: leave it on `system` unless the product needs a switch; then call `Uniwind.setTheme` from the setting
   and persist the choice.

## Notes

- Class merging and variants: the same helpers as web if web uses Tailwind (`tailwind-merge`, `tailwind-variants`),
  from the catalog.
- With pnpm workspaces, packages are symlinked; `@source` paths are relative to `global.css`.
