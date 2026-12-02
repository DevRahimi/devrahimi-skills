# Env in Expo through Varlock

Sources to re-check at run time:

- Varlock Expo integration: https://varlock.dev/integrations/expo/
- Expo environment variables: https://docs.expo.dev/guides/environment-variables/
- EAS environment variables (for builds, with `stack-deploy`): https://docs.expo.dev/eas/environment-variables/

`stack-env` owns the general Varlock setup (schema syntax, type generation, scripts). This file covers what is
specific to Expo.

## How exposure works (checked 2026-12-02)

| | Expo on its own | With Varlock |
|---|---|---|
| Public value | `process.env.EXPO_PUBLIC_<NAME>`, inlined into the bundle | Any item not marked `@sensitive`, read as `ENV.<NAME>` from `varlock/env`, inlined at build time |
| Secret | Must not use the `EXPO_PUBLIC_` prefix | Mark `@sensitive`: never inlined, whatever its name. Readable only in Expo Router `+api` server routes; reading it from native code throws at runtime, and the Babel plugin warns at build time |

Use the Varlock column. The `EXPO_PUBLIC_` prefix isn't needed and isn't the security boundary; `@sensitive` is.

## Setup

1. Install in the app: `pnpm --filter @example-app/native add varlock @varlock/expo-integration` (the integration
   needs Expo SDK 50 or later).
2. `apps/native/babel.config.js` (create it if the template has none):

   ```js
   module.exports = {
     presets: ["babel-preset-expo"],
     plugins: [require("@varlock/expo-integration/babel-plugin")],
   };
   ```

3. `apps/native/metro.config.js`: wrap the default config with `withVarlockMetroConfig` from
   `@varlock/expo-integration/metro-config`, inside the native UI library's wrapper (order in
   [monorepo.md](monorepo.md#metro)).
4. `apps/native/.env.schema`:

   ```env
   # @defaultSensitive=false @defaultRequired=true
   # @generateTsTypes(path=env.d.ts)
   # ---

   # Base URL of the backend the app calls
   # @type=url
   API_URL=

   # Only for +api routes, never native code
   # @sensitive
   SOME_SERVER_KEY=
   ```

   Re-check the decorator names on varlock.dev. Add `env.d.ts` to `tsconfig.json` `include` if `ENV` has no types.
5. Read values in code:

   ```ts
   import { ENV } from "varlock/env";
   const res = await fetch(`${ENV.API_URL}/health`);
   ```

6. Start Expo as usual (`expo start`); the integration loads env when Metro and Babel start, no wrapper command.
7. Clear the Metro cache after changing the Babel or Metro config: `pnpm expo start --clear`.

## Rules

- Values the app needs at runtime (backend URL, a publishable key such as Clerk's or Convex's URL) are
  non-sensitive. Everything else is `@sensitive` or doesn't belong in the app at all.
- The app never talks to email, storage or AI providers with a secret key. It asks the backend, which returns a
  signed URL or the result.
- Per-environment values for builds (preview, production) are set on the build side, with `stack-deploy`. Don't commit
  real values.
- Expo CLI also loads `.env` files on its own. Keep values in the files Varlock reads and check the integration page
  for whether Expo's own loading should be turned off (`EXPO_NO_DOTENV=1`) in this project.
