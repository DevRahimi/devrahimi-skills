---
name: stack-ui-native
description: Sets up the native UI layer of the Expo app from docs/stack.md - HeroUI Native (on Uniwind), Unistyles 3, or Uniwind (Tailwind classes in React Native) - with themes, dark mode, and optional design tokens shared with the web app. Use when styling an Expo or React Native app, adding a component library or theme to apps/native, wiring dark mode on mobile, or keeping web and native looking the same.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Native UI

Sets up how `apps/native` is styled, following `decisions.native-ui` (the `native-ui` key). The Expo app itself,
Metro basics and env come from `stack-mobile`; the web side is `stack-ui-web`.

| Option (`native-ui`) | What it is | Reference |
|---|---|---|
| `heroui-native` | Ready component set; styled with Tailwind v4 classes through Uniwind | [heroui-native.md](references/heroui-native.md) |
| `unistyles` | `StyleSheet`-style API with typed themes, breakpoints and variants; no component set | [unistyles.md](references/unistyles.md) |
| `uniwind` | Tailwind v4 `className` for React Native components; no component set | [uniwind.md](references/uniwind.md) |
| Shared tokens with web | One source of token values used by web CSS and the native theme | [tokens.md](references/tokens.md) |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.native`, `decisions.native-ui`, `decisions.web-ui`,
   `layout.apps.native`, `layout.scope`.
2. `native` must be `expo` and the app must exist (`stack-mobile`). If not, run `stack-mobile` first.
3. `native-ui` missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison
   method). `not-needed` → confirm with the person before adding a library.
4. Check the current official docs for the option before writing code (Context7, or the URLs in its reference).
   These libraries move fast and tie themselves to Expo SDK, React Native and Tailwind versions.
5. Ask whether the web and native apps should share design tokens. Only then follow [tokens.md](references/tokens.md).
6. If design skills (`impeccable`, `emilkowalski/skills`) or a vendor skill for the chosen library are installed, use
   them. Don't install one without asking.

## Steps

1. Check the option's requirements against the app (Expo SDK, React Native, New Architecture, Expo Go vs development
   build). Stop and tell the person if the app doesn't meet them.
2. Install with `pnpm expo install <packages>` inside `apps/native` so native packages match the SDK.
3. Wire Metro, Babel and the CSS or theme entry as the reference says. Keep the Varlock wrapper from `stack-mobile`;
   the order of Metro wrappers is in `stack-mobile/references/monorepo.md`.
4. Define the theme once: light and dark, from tokens (shared ones if agreed).
5. Wrap the root layout with the library's provider, if it has one.
6. Build one real screen with it (a list or a form) to prove the setup.
7. Run the Check section.

## Rules

- **One styling approach in the app.** No mixing `StyleSheet.create` from React Native, Unistyles and `className`
  styling across screens. HeroUI Native counts as Uniwind.
- **Theme in one place.** Colors, spacing, radii and font sizes come from the theme or tokens, never inline literals
  in screens.
- **Dark mode follows the system by default**, with an in-app override only if the product needs one. Persist the
  override and apply it before the first screen renders.
- **Motion**: use Reanimated for anything that animates; respect the OS reduce-motion setting
  (`useReducedMotion` from Reanimated, or `AccessibilityInfo`). No movement when it's on.
- **Accessibility**: every touchable has `accessibilityRole` and an accessible label, touch targets at least 44×44 pt,
  text scales with the system font size, contrast checked in both themes.
- **Loading states**: skeletons for content of known shape, `ActivityIndicator` only for a running action.
- **No web components in native.** `packages/ui` (web registry) is DOM-only. Shared code between web and native is
  tokens, types, schemas and clients, not components.

## Check

Fix failures before reporting done:

1. `pnpm install` from the root completes; `pnpm expo install --check` in `apps/native` reports nothing to fix.
2. `pnpm check-types` passes (for Uniwind and HeroUI Native, start Metro once first so the generated types file
   exists).
3. `pnpm expo start --clear` in `apps/native` boots; the test screen renders in a development build or simulator
   with the right theme.
4. Switch the device between light and dark: the screen follows. If an in-app override exists, it wins and survives
   a restart.
5. Turn on reduce motion: animated pieces stop moving.
6. With shared tokens: change one token value at its source, regenerate, and confirm web and native both change.

## Record

Ask before changing `docs/stack.md`, then:

1. YAML: `native-ui: heroui-native` (or `unistyles`, `uniwind`).
2. Section `## Native UI: <option>`: why, what else was considered, whether tokens are shared with web and where they
   live, the dark mode behaviour, when to revisit.
3. A dated line under `## Changes`, e.g. `- 2026-12-02: native UI set up with Uniwind (stack-ui-native).`
