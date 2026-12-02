# Expo app: EAS or local builds

Facts checked 2026-12-02; re-check at run time: <https://docs.expo.dev/eas/cli/>,
<https://docs.expo.dev/build/eas-json/>, <https://docs.expo.dev/eas/environment-variables/>,
<https://docs.expo.dev/build-reference/build-with-monorepos/>.

Run every command from `apps/native`. `eas.json` and `credentials.json` live there.

## EAS (`hosting.native: eas`)

CLI: `pnpm dlx eas-cli@latest <command>`. The person runs `eas login` themselves and handles Apple/Google
credentials when EAS asks.

1. `pnpm dlx eas-cli@latest init` (links the app to an EAS project), then `pnpm dlx eas-cli@latest build:configure`.
2. Profiles in `eas.json`: keep the defaults (`development` with the dev client, `preview` internal distribution,
   `production`) and add `"environment"` to each so EAS env variables load:

   ```json
   { "build": {
       "development": { "developmentClient": true, "distribution": "internal", "environment": "development" },
       "preview": { "distribution": "internal", "environment": "preview" },
       "production": { "environment": "production" } } }
   ```

3. Env: the app's Varlock schema inlines `@public` items at build time, so EAS needs those values and `APP_ENV`:

   ```bash
   pnpm dlx eas-cli@latest env:set --name APP_ENV --value production --environment production --visibility plaintext
   pnpm dlx eas-cli@latest env:set --name KEY --value "$(APP_ENV=production pnpm exec varlock printenv KEY)" \
     --environment production --visibility plaintext
   ```

   Visibility: `plaintext`, `sensitive` (masked in logs), `secret` (unreadable outside EAS). Anything inlined into the
   app is readable by its users whatever the visibility; secrets never belong in app code (`stack-env`).
4. Build: `pnpm dlx eas-cli@latest build -p all -e preview` to test, `-e production` for release.
5. Submit: `pnpm dlx eas-cli@latest submit -p ios --latest` (and `-p android`), only when the person asks.

`eas build --local` builds on the person's machine with EAS's config; it is marked experimental and doesn't support
`secret` variables.

## Local builds (`hosting.native: local-builds`)

1. `pnpm exec expo prebuild` generates `ios/` and `android/`.
2. Release builds: `APP_ENV=production pnpm exec expo run:ios --configuration Release` and
   `APP_ENV=production pnpm exec expo run:android --variant release`.
3. Store builds: Android `cd android && ./gradlew app:bundleRelease` (an `.aab`); iOS: archive in Xcode.

Docs: <https://docs.expo.dev/guides/local-app-production/>. Signing keys stay with the person, outside the repo.
