---
name: stack-mobile
description: Adds an Expo (React Native) app to the pnpm Turborepo monorepo at apps/native - create-expo-app, Expo Router, pnpm isolated installs, Metro and autolinking in a monorepo, sharing workspace packages (types, validation schemas, API clients), env through Varlock without leaking secrets into the bundle, and hand-offs for auth, native UI and EAS builds. Use when adding a mobile, iOS or Android app, setting up Expo in a monorepo, fixing Metro or duplicate-package errors, or sharing code between web and native.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Mobile (Expo)

Creates and wires the Expo app in `apps/native` (the `native` key). It leaves the native UI library to
`stack-ui-native`, sign-in to `stack-auth`, the API layer to `stack-api`, env file details to `stack-env`, and EAS
builds and store submission (`hosting.native`) to `stack-deploy`.

| Reference | Use |
|---|---|
| [monorepo.md](references/monorepo.md) | Creating the app, pnpm linker, Metro, autolinking, duplicates, sharing packages |
| [env.md](references/env.md) | Varlock in Expo: public vs sensitive values, Metro and Babel wiring |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `project.platforms`, `decisions.native`,
   `decisions.native-ui`, `decisions.auth`, `decisions.backend`, `decisions.api`, `decisions.validation`,
   `decisions.hosting.native`, `layout.scope`, `layout.apps.native`, `layout.packages`.
2. `native` missing or listed in `deferred` → decide it first with the `stack-advisor` skill. `native: not-needed` or
   `platforms` without `native` → confirm with the person before adding an app.
3. `layout.apps.native` missing → ask before adding it (default `apps/native`).
4. Check the current official docs before writing code: https://docs.expo.dev/guides/monorepos/,
   https://docs.expo.dev/more/create-expo/, https://varlock.dev/integrations/expo/ (or the Expo docs tools / Context7
   if available). Note the current SDK version; behaviour below is tied to SDK numbers.

## Steps

1. **Create the app** with the official CLI from the repo root, then connect it to the workspace
   ([monorepo.md](references/monorepo.md#create)):

   ```bash
   pnpm create expo-app@latest apps/native --template default --no-install --no-agents-md
   ```

   Check the flags against `pnpm create expo-app@latest --help` first. Remove anything that makes it a separate
   project (its own `pnpm-workspace.yaml`, lockfile, `.git`), name it `<scope>/native`, then `pnpm install` from the
   root.
2. **Installs**: keep pnpm's isolated linker (the layout default). Switch to `nodeLinker: hoisted` in the root
   `pnpm-workspace.yaml` only after a concrete failure, and record why ([monorepo.md](references/monorepo.md#linker)).
3. **Metro**: start from `getDefaultConfig` of `expo/metro-config`, which handles monorepos. Don't add
   `watchFolders`, `nodeModulesPaths`, `extraNodeModules` or `disableHierarchicalLookup`. Wrappers are added only by
   Varlock and the native UI library, in the order in [monorepo.md](references/monorepo.md#metro).
4. **Native dependencies**: add Expo and React Native packages with `pnpm expo install <pkg>` inside the app so
   versions match the SDK. Check for duplicates of `react`, `react-native` and native modules
   ([monorepo.md](references/monorepo.md#duplicates)).
5. **Routing**: Expo Router comes with the default template. Keep its file-based `app` routes folder as generated.
6. **Env**: add `apps/native/.env.schema` and the Varlock Expo integration ([env.md](references/env.md)). Mark every
   secret `@sensitive`.
7. **Share workspace packages** (types, validation schemas, API clients) by adding them as `"workspace:*"`
   dependencies of the app ([monorepo.md](references/monorepo.md#sharing)).
8. **Hand-offs**, in this order, each with its own skill:
   - `stack-ui-native` for `native-ui`.
   - `stack-auth` for sign-in on native (its Expo section: session storage, redirects, deep links).
   - `stack-api` for the typed client the app calls (or Convex's React client when `backend` has `convex`).
   - `stack-deploy` for `hosting.native` (`eas` or `local-builds`): `eas.json`, build profiles, submit.
9. Run the Check section.

## Rules

- **No secrets in the app bundle.** Anything in the JavaScript bundle can be read by anyone with the app. API keys
  for email, storage, AI or databases stay on the server; the app calls your backend. Only values marked
  non-sensitive in `.env.schema` reach native code.
- **Env through Varlock only.** Read values from the Varlock env module, never `process.env` or
  `process.env.EXPO_PUBLIC_*` directly.
- **One React Native version in the monorepo**, one React version per app. Expo-managed packages are added with
  `pnpm expo install`; if the web app needs a different React version, use a named pnpm catalog for native rather
  than forcing one version on both.
- **Shared packages stay platform-neutral.** Code imported by the app has no Node built-ins (`node:*`), no DOM, no
  server-only modules. Server-only code sits behind its own `exports` subpath that the app never imports.
- **Internal packages ship source** (`exports` pointing at `.ts`), same as for web. Metro compiles them.
- **No manual Metro monorepo config.** If resolution breaks, fix dependencies (declare what you import) before
  touching Metro.
- **Logging**: evlog isn't documented for Expo, so the app doesn't use it. Errors that reach the person use the
  project's `AppError` shape from `stack-logging` when they come from the API.

## Check

Fix failures before reporting done:

1. `pnpm install` from the root completes; no second copy of `react-native` (`pnpm why --depth=10 react-native`).
2. In `apps/native`: `pnpm expo install --check` reports nothing to fix, and `pnpm dlx expo-doctor@latest` passes.
3. `pnpm check-types` passes, including the app and every shared package it imports.
4. In `apps/native`: `pnpm expo export --platform ios` and `pnpm expo export --platform android` bundle without
   errors. Search the output for any value marked `@sensitive` (e.g. `grep -r "<part of a secret>" dist`); it must
   not appear.
5. `pnpm --filter <scope>/native start` boots; the app opens in a simulator, emulator or development build and a
   screen that imports a shared package (e.g. a validation schema) renders.

## Record

Ask before changing `docs/stack.md`, then:

1. YAML: `native: expo`; `platforms` includes `native`; `layout.apps.native: apps/native`. Leave `native-ui` and
   `hosting.native` to their skills.
2. Section `## Native: Expo`: SDK version at setup, linker (`isolated`, or `hoisted` with the failure that forced it),
   which workspace packages the app shares, when to revisit.
3. A dated line under `## Changes`, e.g. `- 2026-12-02: Expo app added at apps/native (stack-mobile).`
