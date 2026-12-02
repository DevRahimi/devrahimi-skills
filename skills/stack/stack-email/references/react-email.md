# React Email (`email.templates: react-email`)

Email templates as React components, rendered to HTML and plain text on the server. Independent of the provider, so
templates survive a provider change.

Sources to re-check at run time:

- Manual setup: https://react.email/docs/getting-started/manual-setup
- Monorepo setup (pnpm): https://react.email/docs/getting-started/monorepo-setup/pnpm
- Rendering: https://react.email/docs/utilities/render
- CLI: https://react.email/docs/cli
- Upgrading: https://react.email/docs/getting-started/updating-react-email

## Facts (checked 2026-12-02)

| Item | Value |
|---|---|
| Packages | `react-email` (components and rendering), `@react-email/ui` (preview server, dev dependency), `react`, `react-dom` |
| Version note | From React Email 6, components (formerly `@react-email/components`) and rendering (formerly `@react-email/render`) are exported from `react-email`; `@react-email/ui` replaced `@react-email/preview-server` |
| Components | `import { Html, Head, Body, Button, … } from "react-email"` |
| Render | `await render(<Template />)` (async), options `pretty`, `plainText`; `toPlainText(html)` from `react-email` |
| Preview | `email dev` (options `--dir`, default `emails`, `--port`), runs on localhost:3000 by default |
| Export | `email export --outDir out` for static HTML (rarely needed) |

The docs' install commands use `-E` (exact versions). Follow this repo's rule instead: latest at install time, shared
versions in the pnpm catalog.

## Where templates live

| Situation | Location |
|---|---|
| Only the web app sends, backend is `framework-routes` | `apps/web/src/emails/` (preview with `--dir src/emails`) |
| Sent from `apps/server`, from Convex, or from more than one app | `packages/email` (`@example-app/email`) |

Ask if unsure; add `packages/email` to `layout.packages` with approval.

## Steps (package version)

1. Create `packages/email/package.json`:

   ```json
   {
     "name": "@example-app/email",
     "private": true,
     "type": "module",
     "scripts": { "email:dev": "email dev --dir emails --port 3030" },
     "exports": { "./*": "./emails/*.tsx" }
   }
   ```

   Pick a port that doesn't clash with the web app.
2. `pnpm --filter @example-app/email add react-email react react-dom` and
   `pnpm --filter @example-app/email add -D @react-email/ui`. Use `"catalog:"` for `react`/`react-dom`.
3. One file per email in `emails/`, default-exporting a component with typed props and `PreviewProps` for the
   preview server. Shared header, footer and styles in `emails/_components/` (folders starting with `_` are skipped
   by the preview).
4. Add `"@example-app/email": "workspace:*"` to whatever sends, and render there:

   ```ts
   import { render, toPlainText } from "react-email";
   import VerifyEmail from "@example-app/email/verify-email";

   const html = await render(<VerifyEmail url={url} />);
   const text = toPlainText(html);
   ```

5. Add `email:dev` to Turborepo only as a separate task (not part of `dev`), so the preview runs on demand.

## Rules

- Templates take data as props; they never fetch data or read env. The sender passes absolute URLs.
- Keep the subject next to the template (an exported `subject` function) so it's reviewed with it.
- Check every template in the preview in light and dark mode and in the plain-text view before shipping.
- Links in emails are absolute, on the app's public URL from env, and contain only single-use tokens.
