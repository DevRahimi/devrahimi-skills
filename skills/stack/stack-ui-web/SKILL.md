---
name: stack-ui-web
description: Sets up the web app's UI layer from docs/stack.md - the @devrahimi-cn shadcn registry in a shared packages/ui (Base UI, Tailwind v4, shadcn monorepo setup), Tailwind only, or bespoke CSS (CSS Modules or plain CSS) - plus theme tokens, dark mode, motion and loading-state rules. Use when adding UI components, installing registry items, setting up Tailwind, styling, theming or dark mode in a TanStack Start or Next.js app, or when docs/stack.md has a web-ui decision to wire up.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Web UI

Sets up how the web app is styled and where its components come from, following `decisions.web-ui` in
`docs/stack.md`. It owns the `web` and `web-ui` keys, but the framework app itself (`pnpm create @tanstack/start` or
`pnpm create next-app`) is created by `stack-scaffold`. Forms, data loading and auth screens belong to their own
skills; this skill only gives them components and styles.

| Approach (`web-ui.approach`) | Reference |
|---|---|
| `registry`: `@devrahimi-cn` items installed into `packages/ui` | [registry.md](references/registry.md) |
| `tailwind`: Tailwind v4 in the app, components written by hand | [tailwind.md](references/tailwind.md) |
| `bespoke`: CSS Modules or plain CSS, no Tailwind | [bespoke.md](references/bespoke.md) |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.web`, `decisions.web-ui` (`approach`, `registry`,
   `css`), `layout.scope`, `layout.apps.web`, `layout.packages.ui`.
2. `web-ui` missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison method).
   `web-ui: not-needed` → confirm with the person before adding any UI setup.
3. `approach: registry` needs `layout.packages.ui`. Missing → ask before adding it to `layout` (default
   `packages/ui`).
4. `approach: bespoke` needs `web-ui.css` (`css-modules` or `plain-css`). Missing → ask.
5. Check the current official docs before writing config: ui.shadcn.com (monorepo, namespaced registries, CLI),
   tailwindcss.com (framework guide for `decisions.web`), and the registry's own docs at
   https://devrahimi-cn.vercel.app/docs. Package names, CLI flags and config keys change.
6. Look for design skills: `taste-skill` (marketing pages), `impeccable` (product UI), `emilkowalski/skills` (motion
   and interaction polish). If any is installed (globally or in the project), use it for visual and interaction
   decisions. Don't install one without asking.

## Steps

1. Confirm the web app exists at `layout.apps.web` and starts (`pnpm --filter <scope>/web dev` or the root `dev`
   script). If it doesn't exist, stop and hand over to `stack-scaffold`.
2. Follow the reference for the approach:
   - `registry` → [registry.md](references/registry.md): create `packages/ui`, write both `components.json` files,
     register the registry, install `structural`, then the items the app needs.
   - `tailwind` → [tailwind.md](references/tailwind.md): Tailwind v4 through the framework's integration.
   - `bespoke` → [bespoke.md](references/bespoke.md): CSS Modules or plain CSS, plus the accessibility work for
     interactive widgets.
3. Put theme tokens in one place (see Rules) and wire dark mode the way the reference describes.
4. Add only the components the current task needs. Never install a whole registry "just in case".
5. Shared versions: anything used by more than one workspace package (`react`, `react-dom`, `tailwindcss`,
   `@tailwindcss/vite` or `@tailwindcss/postcss`) goes in the pnpm catalog and is referenced as `"catalog:"`.
6. Run the Check section.

## Rules

- **One approach per app.** No Tailwind in a `bespoke` app; no second component library next to the registry.
  Mixing (bespoke visuals plus a few registry components for dialogs, menus, comboboxes) only when `docs/stack.md`
  records that the person agreed to it.
- **The registry is read-only.** Install from it, customize the installed copies in the project, never change or
  extend the registry itself. It holds UI pieces, hooks and utilities only: no app foundations, auth forms or
  layouts come from it.
- **Tokens in one place.** Colors, radii, fonts, spacing scale and shadows are CSS custom properties defined once
  (`packages/ui` globals for `registry`, the app's main stylesheet otherwise). Components use tokens, never raw hex
  values or one-off sizes.
- **Dark mode.** One mechanism per project: a `.dark` class on `<html>` (the registry's `structural` style expects
  this) or `prefers-color-scheme` only. Set the class before first paint to avoid a flash, and keep theme values on
  `<html>` so portals (dialogs, menus, toasts) inherit them.
- **Motion.** Animate `transform` and `opacity`. Every animation has a `prefers-reduced-motion: reduce` path that
  removes movement (fades may stay). No animation on keyboard-driven actions or high-frequency surfaces.
- **Loading states.** Skeletons for content whose shape is known (lists, cards, page sections); spinners only for a
  running action (a submitting button). Keep the layout stable while loading.
- **Accessibility.** Every control is reachable and usable by keyboard, has a visible focus style, an accessible
  name, and enough contrast in both themes. Interactive widgets built by hand follow the WAI-ARIA Authoring
  Practices pattern for that widget (details in [bespoke.md](references/bespoke.md)).
- **Imports.** Registry components are imported from the package, `@<scope>/ui/components/<name>`, never by relative
  path into `packages/ui`.
- **No `process.env` in UI code.** Anything configurable comes through the app's Varlock env module (`stack-env`).

## Check

Run from the repo root and fix failures before reporting done:

1. `pnpm install` completes without peer dependency errors for React or Tailwind.
2. `pnpm check-types` passes (for `registry`: `packages/ui` and the web app).
3. The lint/format check from `stack-tooling` passes.
4. `pnpm build` succeeds.
5. The web app's `dev` starts; open a page that uses a token, a component, and dark mode. Toggle dark mode and
   confirm a dialog or menu (rendered in a portal) also switches.
6. `registry` only: every file the shadcn CLI wrote is under `layout.packages.ui` (check `git status`), and the app
   imports them as `@<scope>/ui/components/<name>`.
7. With reduced motion turned on in the OS, animated components no longer move.

## Record

Ask before changing `docs/stack.md`, then:

1. YAML: `web-ui: { approach: registry, registry: "@devrahimi-cn" }`, `{ approach: tailwind }` or
   `{ approach: bespoke, css: css-modules }`. Add `packages.ui` to `layout` if it was created.
2. Section `## Web UI: <approach>`: why, what else was considered, whether mixing is allowed and for which pieces,
   the dark mode mechanism, when to revisit.
3. A dated line under `## Changes`, e.g. `- 2026-12-02: web UI set up with the registry in packages/ui (stack-ui-web).`
