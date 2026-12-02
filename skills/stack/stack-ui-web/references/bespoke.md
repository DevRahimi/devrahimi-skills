# Bespoke approach (`web-ui.approach: bespoke`)

Hand-written JSX and CSS for distinctive or editorial design. No Tailwind, no component registry (unless mixing was
agreed, see the end). `web-ui.css` decides the CSS style.

Sources to re-check at run time:

- Vite CSS Modules (TanStack Start): https://vite.dev/guide/features#css-modules
- Next.js CSS: https://nextjs.org/docs/app/getting-started/css
- WAI-ARIA Authoring Practices patterns: https://www.w3.org/WAI/ARIA/apg/patterns/
- MDN `<dialog>`: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog
- MDN Popover API: https://developer.mozilla.org/en-US/docs/Web/API/Popover_API

## `css: css-modules`

- Both Vite (TanStack Start) and Next.js support `*.module.css` without extra packages.
- One module per component, next to it (`button.tsx` + `button.module.css`). Class names are local; compose with
  `composes:` or by joining class names.
- Global styles (reset, tokens, typography, `@font-face`) live in one global stylesheet imported once at the root:
  TanStack Start through `?url` in `__root.tsx` `head().links`; Next.js by importing it in the root layout.
- Type checking: add a `*.module.css` declaration only if the framework's types don't already cover it.

## `css: plain-css`

- One global entry stylesheet that `@import`s the rest in a fixed order, using cascade layers:

  ```css
  @layer reset, tokens, base, components, utilities;
  ```

- Component classes follow one naming scheme for the whole project (for example `.card`, `.card__title`), written down
  in `docs/stack.md`'s Web UI section.
- No global element styling outside `reset` and `base`.

## Tokens and dark mode (both styles)

```css
@layer tokens {
  :root {
    color-scheme: light dark;
    --color-bg: #ffffff;
    --color-fg: #111111;
    --radius-md: 0.5rem;
    --space-1: 0.25rem;
  }
  :root.dark { --color-bg: #111111; --color-fg: #f5f5f5; }
}
```

- Tokens defined once, in the global stylesheet. Components read `var(--…)`, never raw values.
- Dark mode: either `@media (prefers-color-scheme: dark)` only, or a `.dark` class on `<html>` set before first paint.
  Pick one and record it.
- Motion: wrap movement in `@media (prefers-reduced-motion: no-preference)` or remove it under `reduce`.

## Accessibility work you now own

Without a component library, these are built and tested by hand. Follow the matching WAI-ARIA Authoring Practices
pattern for each and test with a keyboard and a screen reader.

| Widget | Must have |
|---|---|
| Modal dialog | Prefer native `<dialog>` opened with `showModal()`: it makes the rest of the page inert and closes on Escape. Focus moves into the dialog on open and returns to the trigger on close. Accessible name via `aria-labelledby`. Body scroll locked while open. |
| Menu / dropdown | Trigger has `aria-haspopup` and `aria-expanded`. Arrow keys move between items, Home/End jump, Escape closes and returns focus, typing a letter jumps to the item. Closes on outside click. |
| Combobox / autocomplete | `role="combobox"` input with `aria-expanded`, `aria-controls` and `aria-activedescendant`; listbox options with `aria-selected`. Arrow keys, Enter to pick, Escape to close. Announce result counts. |
| Popover / tooltip | Native `popover` attribute where it fits (light dismiss, top layer). Tooltips show on focus as well as hover, never hold interactive content, dismiss on Escape. |
| Tabs | `role="tablist"`/`tab`/`tabpanel`, arrow keys between tabs, only the active tab in the tab order. |
| Toasts | A polite live region; don't steal focus; pause timers on hover and focus. |

General: visible focus styles (`:focus-visible`), focus never lost to `<body>` after closing something, positioned
overlays stay inside the viewport, contrast checked in both themes.

## Mixing with the registry

Only when `docs/stack.md` records that the person agreed. Then:

1. Suggest registry components only for the hard interactive pieces above (dialog, menu, combobox, popover, select).
2. Mixing brings Tailwind v4 with it (the registry needs it). Set it up as in [registry.md](registry.md), keep
   Tailwind scoped to those components, and keep the bespoke tokens as the source of truth: map the registry's
   semantic tokens (`--background`, `--primary`, …) to the bespoke ones in one place.
3. Record which pieces come from the registry in the Web UI section.
