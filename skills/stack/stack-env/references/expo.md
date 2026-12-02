# Expo

Docs: <https://varlock.dev/integrations/expo/> (checked 2026-12-02).

## Setup

1. `pnpm --filter <native-app> add @varlock/expo-integration varlock` (`varlock` via the catalog).
2. Babel: add `require('@varlock/expo-integration/babel-plugin')` to `plugins` in `babel.config.js` (create it with
   Expo's default preset if the app has none).
3. Metro: wrap the config with `withVarlockMetroConfig(config)` from `@varlock/expo-integration/metro-config` in
   `metro.config.js`.
4. Clear the Metro cache once after wiring: `pnpm --filter <native-app> exec expo start --clear`.

Check exact file shapes against the page; Expo's config files change between SDKs.

## What reaches the app

- Non-sensitive items referenced through `ENV.X` are inlined at compile time. Anything in an app binary can be read
  by whoever has it: mark `@public` only what is safe there.
- Sensitive items throw at runtime in app code (with a build warning). They work only in Expo Router API routes
  (`+api` files), which run on a server.
- No `EXPO_PUBLIC_` prefix and no `varlock run` wrapper needed. Don't add the prefix to new names.

## Environments

The environment flag picks the files. For builds, set `APP_ENV` in the build command or EAS profile
(e.g. `APP_ENV=production eas build …`); `stack-deploy` owns the EAS side.

## Check

`expo start` loads without Varlock errors; a screen reading a public item shows the value; reading a sensitive item
from a screen fails.
