# HeroUI Native (`native-ui: heroui-native`)

A ready component set for React Native, styled with Tailwind v4 classes through Uniwind. Choosing it means Uniwind is
set up too (follow [uniwind.md](uniwind.md) first).

Sources to re-check at run time:

- Quick start: https://heroui.com/docs/native/getting-started/quick-start
- Theming: https://heroui.com/docs/native/getting-started/theming
- Component docs: https://heroui.com/docs/native

## Facts (checked 2026-12-02)

| Item | Value |
|---|---|
| Package | `heroui-native` (1.x at the time of checking) |
| Required peers | `react-native-reanimated`, `react-native-gesture-handler`, `react-native-worklets`, `react-native-safe-area-context`, `react-native-svg`, `tailwind-variants`, `tailwind-merge` |
| Optional peers | `react-native-screens` (BottomSheet, Dialog, Menu, Popover, Select, Toast); `@lodev09/react-native-true-sheet` (BottomSheet, and Menu/Popover/Select with `presentation="bottom-sheet"`) |
| Styling | Uniwind + Tailwind CSS v4 |
| Root wrappers | `GestureHandlerRootView` (`style={{ flex: 1 }}`) around `HeroUINativeProvider` |
| Theming | CSS variables in `global.css`, per theme under `@layer theme { @variant light {…} @variant dark {…} }`; `--accent` is a background, `--accent-foreground` the text on it |
| Dark mode | Through Uniwind: follows the system, `Uniwind.setTheme("light" \| "dark" \| "system")` to override |

## Steps

1. Set up Uniwind ([uniwind.md](uniwind.md)).
2. In `apps/native`:

   ```bash
   pnpm expo install heroui-native react-native-reanimated react-native-gesture-handler react-native-worklets react-native-safe-area-context react-native-svg tailwind-variants tailwind-merge
   ```

   Add `react-native-screens` (and the true-sheet package) only if a component you use needs it. Check the
   peer ranges on the quick start page against what `pnpm expo install` picked.
3. `global.css` (the Uniwind entry):

   ```css
   @import "tailwindcss";
   @import "uniwind";
   @import "heroui-native/styles";
   ```

   Older `heroui-native` versions also needed an `@source` line for `node_modules/heroui-native/lib`; the docs say
   it's not required from 1.0.8.
4. Metro: follow the quick start's `metro.config.js`. If it wraps the config with Reanimated's Metro helper, keep that
   inside `withUniwindConfig`, with the Varlock wrapper inside both. `withUniwindConfig` stays outermost.
5. Root layout (`app/_layout.tsx`): import `../global.css` (path to the Uniwind entry), then render
   `GestureHandlerRootView` → `HeroUINativeProvider` → the Expo Router `Stack`/`Slot`.
6. Theme: override the variables you need in `global.css` under `@layer theme`, light and dark. With shared tokens,
   generate these values ([tokens.md](tokens.md)).
7. Build one screen with HeroUI components and run the Check section of `SKILL.md`.

## Notes

- Pairs with HeroUI on the web for a shared look, but the web side of this stack uses `stack-ui-web`'s approaches;
  a shared look comes from shared tokens unless the person chose HeroUI for web too (off-list).
- Custom themes beyond light and dark must define the same variables and be registered with Uniwind's
  `extraThemes` in `metro.config.js`.
