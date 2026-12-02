# Unistyles 3 (`native-ui: unistyles`)

A `StyleSheet`-compatible API with typed themes, breakpoints, variants and runtime values (insets, screen size),
updated on the native side without re-renders. No component set.

Sources to re-check at run time:

- Getting started: https://www.unistyl.es/v3/start/getting-started
- Configuration: https://www.unistyl.es/v3/start/configuration
- Metro integration: https://www.unistyl.es/v3/other/metro
- Expo Router: https://www.unistyl.es/v3/guides/expo-router

## Facts (checked 2026-12-02)

| Item | Value |
|---|---|
| Packages | `react-native-unistyles` (3.9 at the time of checking) and `react-native-nitro-modules`. The docs say to pin `react-native-nitro-modules` to a fixed version: use the version the getting-started page names, in the catalog, without a range. |
| Requirements | React Native 0.85+, React 19+, New Architecture (no opt-out), Expo SDK 56+, Xcode 16.4+ |
| Expo Go | Not supported (custom native code). Use a development build. |
| Bundler setup | Metro integration since 3.9: `withUnistylesConfig` from `react-native-unistyles/metro`, nothing to configure. The Babel plugin is deprecated (removed in 4.0). Never both: Unistyles throws. |
| Variants | With the Metro integration, use the styles returned by `styles.useVariants(...)`; calling it doesn't change `styles` |
| Config | `StyleSheet.configure({ themes, breakpoints, settings })`, called before any `StyleSheet.create`. `settings.adaptiveThemes: true` follows the system; `initialTheme` sets a fixed start theme. Setting both throws. |
| Types | Augment `react-native-unistyles` with `UnistylesThemes` and `UnistylesBreakpoints` |
| Expo Router entry | `package.json` `"main": "index.ts"`; `index.ts` imports `expo-router/entry` and `./unistyles` |

The version pin on `react-native-nitro-modules` is the library's own requirement and the one exception to "no pinned
versions": record it in `docs/stack.md` with the reason.

## Steps

1. Confirm the app meets the requirements (SDK, New Architecture) and that the team is fine with a development build
   instead of Expo Go.
2. In `apps/native`: `pnpm expo install react-native-unistyles react-native-nitro-modules`, then set
   `react-native-nitro-modules` to the exact version from the docs.
3. `metro.config.js`:

   ```js
   const { getDefaultConfig } = require("expo/metro-config");
   const { withVarlockMetroConfig } = require("@varlock/expo-integration/metro-config");
   const { withUnistylesConfig } = require("react-native-unistyles/metro");

   const config = getDefaultConfig(__dirname);
   module.exports = withUnistylesConfig(withVarlockMetroConfig(config));
   ```

   Remove `react-native-unistyles/plugin` from `babel.config.js` if present.
4. `apps/native/unistyles.ts`: define `light` and `dark` themes (from tokens), breakpoints, the type augmentation and
   `StyleSheet.configure({ themes, breakpoints, settings: { adaptiveThemes: true } })`.
5. Entry: change `"main"` from `expo-router/entry` to `index.ts` and create:

   ```ts
   import "expo-router/entry";
   import "./unistyles";
   ```

   For web static rendering, also import `./unistyles` in `app/+html.tsx` (see the Expo Router guide; server output
   needs `useServerUnistyles`).
6. Build the development client (`pnpm expo prebuild --clean` then `pnpm expo run:ios` / `run:android`, or an EAS
   development build through `stack-deploy`).
7. Write styles with `StyleSheet.create((theme, rt) => ({ … }))` from `react-native-unistyles`.
8. Theme switching: with `adaptiveThemes` on, the system decides. For an in-app override, turn adaptive themes off
   and set the theme through `UnistylesRuntime` (check the current method names in the docs).

## Notes

- A component from another library that takes `style` updates with the theme through the Metro integration; wrap it
  with `withUnistyles` only if it doesn't.
- Clear Metro's cache after switching from the Babel plugin: `pnpm expo start --clear`.
