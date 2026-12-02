# Registry approach (`web-ui.approach: registry`)

Components, hooks and utilities come from the DevRahimi shadcn registry and are installed as source into the shared
`packages/ui` workspace package. The web app imports them from the package.

Sources to re-check at run time:

- shadcn monorepo: https://ui.shadcn.com/docs/monorepo
- shadcn namespaced registries: https://ui.shadcn.com/docs/registry/namespace
- shadcn CLI: https://ui.shadcn.com/docs/cli
- `registry-item.json` target placeholders: https://ui.shadcn.com/docs/registry/registry-item-json
- shadcn's own monorepo templates (`templates/start-monorepo`, `templates/next-monorepo` in `shadcn-ui/ui` on GitHub)
- The registry's docs: https://devrahimi-cn.vercel.app/docs/installation, `/docs/theming`, `/docs/frameworks`,
  `/docs/styles/structural`; index at https://devrahimi-cn.vercel.app/r/registry.json

## What the registry is (checked 2026-12-02)

| Fact | Value |
|---|---|
| Index | `https://devrahimi-cn.vercel.app/r/registry.json`, about 157 items |
| Item URL | `https://devrahimi-cn.vercel.app/r/{name}.json` |
| Base | Base UI (`@base-ui/react`), React 19, Tailwind CSS v4, TypeScript; `cn` npm package for class merging |
| Item types | `registry:ui` (most), `registry:component`, `registry:hook`, `registry:lib`, a few `registry:block`, one `registry:style` named `structural` |
| Namespace used inside items | `@devrahimi-cn`: every `registryDependencies` entry is `@devrahimi-cn/<item>` |
| `structural` | Tailwind token mappings (`@theme inline`), custom utilities, animation rules, `@custom-variant dark (&:is(.dark *))`. Installs `styles/structural.css` (or `src/styles/` with a `src` folder). Almost every item depends on it. |
| File targets | Items use shadcn's alias placeholders (`@ui/…`, `@components/…`, `@lib/…`, `@hooks/…`), resolved against the `aliases` in the `components.json` of the place the CLI runs |

**Namespace.** Register the registry as `@devrahimi-cn` in `components.json`, the same name `docs/stack.md` uses
(`web-ui.registry: "@devrahimi-cn"`). Items name their dependencies as `@devrahimi-cn/<item>`, and the shadcn CLI
fetches each dependency from the registry named in its namespace and never adds registries by itself (checked
2026-12-02), so any other name makes the first dependency (`@devrahimi-cn/structural`) fail to resolve. Re-check the
registry's installation page; if it ever changes its namespace, follow it.

## Layout

```
packages/ui/
  components.json
  package.json            # "@<scope>/ui"
  tsconfig.json           # paths: "@<scope>/ui/*" -> "./src/*"
  src/
    components/           # registry ui items and components land here
    hooks/
    lib/                  # utils.ts and registry libs
    styles/
      globals.css         # Tailwind entry, @source lines, token values
      structural.css      # installed by the structural item
apps/web/
  components.json         # points at packages/ui
```

## Steps

1. **Don't run `shadcn init --monorepo` inside the project.** It scaffolds a whole new monorepo. The app already
   exists; create `packages/ui` by hand, matching shadcn's monorepo template.
2. **`packages/ui/package.json`** (shape from shadcn's monorepo templates, checked 2026-12-02):

   ```json
   {
     "name": "@example-app/ui",
     "private": true,
     "type": "module",
     "exports": {
       "./globals.css": "./src/styles/globals.css",
       "./lib/*": "./src/lib/*.ts",
       "./components/*": "./src/components/*.tsx",
       "./hooks/*": "./src/hooks/*.ts"
     }
   }
   ```

   Use `layout.scope` for the name. Add `react`, `react-dom` (peer or dependency, `"catalog:"`) and `tailwindcss`.
   Next.js only: also export `"./postcss.config": "./postcss.config.mjs"` and put the PostCSS config there (see
   step 6). Item dependencies (`@base-ui/react`, `cn`, `class-variance-authority`, `tw-animate-css`, `shadcn`) are
   added by the CLI on install; move any that another workspace package also uses into the catalog.
3. **`packages/ui/tsconfig.json`**: extend `packages/config`'s base and set
   `"paths": { "@example-app/ui/*": ["./src/*"] }`. The shadcn CLI resolves aliases through these paths.
4. **`packages/ui/components.json`** (field names checked 2026-12-02):

   ```json
   {
     "$schema": "https://ui.shadcn.com/schema.json",
     "style": "<same as the app>",
     "rsc": false,
     "tsx": true,
     "tailwind": { "config": "", "css": "src/styles/globals.css", "baseColor": "neutral", "cssVariables": true },
     "iconLibrary": "lucide",
     "aliases": {
       "components": "@example-app/ui/components",
       "ui": "@example-app/ui/components",
       "hooks": "@example-app/ui/hooks",
       "lib": "@example-app/ui/lib",
       "utils": "@example-app/ui/lib/utils"
     },
     "registries": {
       "@devrahimi-cn": "https://devrahimi-cn.vercel.app/r/{name}.json"
     }
   }
   ```

   - `rsc`: `true` for Next.js App Router, `false` for TanStack Start.
   - `style`: the Base UI style. `shadcn init --base base` wrote `base-nova` when checked; use what the current CLI
     writes for `--base base`.
   - `tailwind.config` stays empty for Tailwind v4.
5. **`apps/web/components.json`**: same `style`, `iconLibrary`, `baseColor` and `registries` (shadcn requires the
   first three to match). Aliases:

   ```json
   "tailwind": { "config": "", "css": "../../packages/ui/src/styles/globals.css", "baseColor": "neutral", "cssVariables": true },
   "aliases": {
     "components": "@/components",
     "hooks": "@/hooks",
     "lib": "@/lib",
     "utils": "@example-app/ui/lib/utils",
     "ui": "@example-app/ui/components"
   }
   ```

   Add `"@example-app/ui/*": ["../../packages/ui/src/*"]` to the app's tsconfig `paths` and
   `"@example-app/ui": "workspace:*"` to its dependencies.
6. **Tailwind v4 wiring in the app** (see [tailwind.md](tailwind.md) for the framework details):
   - TanStack Start: `@tailwindcss/vite` plugin in `vite.config.ts`; in `src/routes/__root.tsx`
     `import appCss from "@example-app/ui/globals.css?url"` and add `{ rel: "stylesheet", href: appCss }` to
     `head().links`.
   - Next.js: `packages/ui/postcss.config.mjs` with the `@tailwindcss/postcss` plugin;
     `apps/web/postcss.config.mjs` re-exports it (`export { default } from "@example-app/ui/postcss.config";`);
     import `@example-app/ui/globals.css` in the root layout.
7. **Install `structural` first, from `packages/ui`:**

   ```bash
   pnpm dlx shadcn@latest add @devrahimi-cn/structural --cwd packages/ui
   ```

   It lands in `packages/ui/src/styles/structural.css`. Installation does **not** add the import. Write
   `packages/ui/src/styles/globals.css`:

   ```css
   @import "tailwindcss";
   @import "./structural.css";

   @source "../../../../apps/**/*.{ts,tsx}";
   @source "../**/*.{ts,tsx}";

   :root {
     /* semantic token values: --background, --foreground, --primary, --border, --ring, --radius, ... */
   }
   .dark {
     /* the same tokens for dark mode */
   }
   ```

   Fix the `@source` paths to the real layout (they are relative to this file). Token names come from the registry's
   theming page; values are full CSS colors (`oklch(…)`, `#…`). Define every token the installed items use.
8. **Install items, always with `--cwd packages/ui`:**

   ```bash
   pnpm dlx shadcn@latest add @devrahimi-cn/button @devrahimi-cn/dialog --cwd packages/ui
   ```

   Running from `packages/ui` makes every alias (`@ui`, `@components`, `@lib`, `@hooks`) resolve inside the package,
   so an item and its lib and hook dependencies land together. Running from `apps/web` sends `ui` items to
   `packages/ui` but `lib`, `hook` and `component` files to the app, which `packages/ui` cannot import.
   Discovery: `pnpm dlx shadcn@latest search @devrahimi-cn -q <word>`, `… view @devrahimi-cn/<item>`,
   `… list @devrahimi-cn`. Preview with `--dry-run` before a large install.
9. **Use them in the app:** `import { Button } from "@example-app/ui/components/button"`. Utilities:
   `@example-app/ui/lib/utils`.
10. **Dark mode:** `structural` uses a `.dark` class on an ancestor. Put the class (and any named theme class) on
    `<html>` and set it before first paint (an inline script in the document head, or the framework's documented
    way). The registry's optional `app-color-mode` component can provide the toggle.

## Rules for this approach

- Every `add` runs with `--cwd packages/ui`. After each install, check `git status`: new files only under
  `packages/ui`, and `apps/web` changed only where you edited it.
- Edit installed copies freely; they are project code now. Re-running `add` with `--overwrite` replaces local edits,
  so check `--diff` first.
- Blocks (`data-table`, `data-grid`, `event-calendar`) are large. Install one only when a feature needs it.
- Don't copy items from other registries into `packages/ui` unless the person asks; one component source per project.

## Common failures

| Symptom | Cause |
|---|---|
| `Unknown registry "@devrahimi-cn"` | The namespace isn't in the `registries` of the `components.json` the CLI used (check `--cwd`) |
| Styles missing on components | `structural.css` not imported in `globals.css`, or `@source` doesn't cover the app or the package |
| Dark mode only partly applies | `.dark` set on `body` or a wrapper instead of `<html>`; portals render outside it |
| Type errors on `@example-app/ui/...` | Missing `paths` entry in the app's tsconfig or missing `exports` entry in `packages/ui/package.json` |
