# Tailwind approach (`web-ui.approach: tailwind`)

Tailwind CSS v4 in the web app, components written by hand. No component registry. Also used as the Tailwind wiring
for the `registry` approach (there the CSS entry lives in `packages/ui`, see [registry.md](registry.md)).

Sources to re-check at run time:

- TanStack Start: https://tailwindcss.com/docs/installation/framework-guides/tanstack-start
- Next.js: https://tailwindcss.com/docs/installation/framework-guides/nextjs
- Theme variables: https://tailwindcss.com/docs/theme
- Dark mode: https://tailwindcss.com/docs/dark-mode

Tailwind v4 is configured in CSS. There is no `tailwind.config.js` unless a plugin requires one.

## Setup per framework (checked 2026-12-02)

| `decisions.web` | Packages | Wiring | CSS entry |
|---|---|---|---|
| `tanstack-start` | `tailwindcss`, `@tailwindcss/vite` | Add `tailwindcss()` from `@tailwindcss/vite` to `plugins` in `vite.config.ts`, next to `tanstackStart()` | `src/styles.css`, imported in `src/routes/__root.tsx` as `import appCss from "../styles.css?url"` and linked through `head().links: [{ rel: "stylesheet", href: appCss }]` |
| `nextjs` | `tailwindcss`, `@tailwindcss/postcss`, `postcss` | `postcss.config.mjs` with `plugins: { "@tailwindcss/postcss": {} }` | `app/globals.css` (or `src/app/globals.css`), imported in the root layout |

Install into the web app, for example:

```bash
pnpm --filter @example-app/web add tailwindcss @tailwindcss/vite
```

If the framework CLI already set Tailwind up, keep its wiring and only check it matches the table. Keep any other
plugins the Start CLI generated (path resolution, devtools) as they are.

## CSS entry

```css
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

@theme {
  --font-sans: "<font>", ui-sans-serif, system-ui, sans-serif;
  --radius-md: 0.5rem;
}

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.2 0 0);
  --primary: oklch(0.55 0.2 260);
}
.dark {
  --background: oklch(0.18 0 0);
  --foreground: oklch(0.97 0 0);
  --primary: oklch(0.7 0.15 260);
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
}
```

- Semantic tokens (`--background`, `--primary`, …) hold values per theme; `@theme inline` maps them to utilities
  (`bg-background`, `text-primary`). This is the one place colors are defined.
- Leave out the `@custom-variant` line to follow the OS setting only (`prefers-color-scheme`, Tailwind's default).
  With it, put `.dark` on `<html>` and set it before first paint.
- If a workspace package outside the app holds components with Tailwind classes, add an `@source` line for it.

## Components

- Write components in the app (`<app>/src/components/`) or, when several apps share them, in `packages/ui` with the
  same `exports` shape as the registry approach.
- Class merging: one helper (`cn` from the `cn` package, or `clsx` + `tailwind-merge`), used everywhere.
- Variants: one approach (`class-variance-authority` or `tailwind-variants`) if variants are needed.
- Dialogs, menus, comboboxes, tooltips: build them with the accessibility work listed in [bespoke.md](bespoke.md),
  or use a headless library such as Base UI if the person agrees (record it under `off-list` if it isn't in the
  vocabulary).
