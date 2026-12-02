# Convex Resend component (`email.provider: resend`, `backend` has `convex`)

The official Convex component for Resend: queueing, batching, durable retries, idempotency and rate limiting, with
email status stored in Convex. Use it instead of calling the `resend` SDK directly from Convex functions.

Sources to re-check at run time:

- README: https://github.com/get-convex/resend
- Component page: https://www.convex.dev/components/resend
- Resend domains and webhooks: see [resend.md](resend.md)

## Facts (checked 2026-12-02)

| Item | Value |
|---|---|
| Package | `@convex-dev/resend` (0.x at the time of checking) |
| Register | `convex/convex.config.ts`: `import resend from "@convex-dev/resend/convex.config.js"`, `app.use(resend)` |
| Client | `new Resend(components.resend, options)` from `@convex-dev/resend` |
| `testMode` | **Default `true`**: only test addresses (`…@resend.dev`) are allowed. Set `testMode: false` to email real people. |
| Send | `await resend.sendEmail(ctx, { from, to, subject, html, text?, replyTo?, idempotencyKey? })` from a mutation or action; returns an `EmailId` |
| Status | `resend.status(ctx, emailId)`; `resend.cancelEmail(ctx, emailId)` before it reaches Resend |
| Env (Convex deployment) | `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET` (or pass `apiKey` / `webhookSecret` in the options) |
| Webhook | `convex/http.ts` route (e.g. `POST /resend-webhook`) calling `resend.handleResendEventWebhook(ctx, req)`; register `https://<deployment>.convex.site/resend-webhook` in Resend with all `email.*` events |
| Events | `onEmailEvent: internal.<module>.<handler>` option; the handler is an internal mutation with `vOnEmailEventArgs` |
| Retention | Finalized emails are kept until you clean them: `components.resend.lib.cleanupOldEmails` / `cleanupAbandonedEmails`, e.g. from an hourly cron |
| React Email | Rendering needs Node: render in a `"use node"` action, then call `sendEmail` with `html` |

## Steps

1. In `packages/backend` (where `convex/` lives): `pnpm add @convex-dev/resend`.
2. Register the component in `convex/convex.config.ts` and run the Convex dev server so it generates
   `components.resend`.
3. `convex/email.ts`: create the `Resend` instance. Set `testMode` from an env var (true in dev, false in
   production) so development can't email real people by accident.
4. Set env on the Convex deployments: `pnpm exec convex env set RESEND_API_KEY …` (and the webhook secret). These
   don't go in a Varlock schema read by the web app; record them in `docs/stack.md` and in `stack-deploy`'s env sync.
5. One function per kind of email. Templates: render with React Email in a Node action
   ([react-email.md](react-email.md)); if the import fails to bundle in the action, use `@react-email/render`'s
   `render` (what the component's README uses) and record why.
6. Webhook route in `convex/http.ts`, the `onEmailEvent` handler marking bounced/complained addresses, and the
   cleanup cron.
7. Test with `delivered@resend.dev` and `bounced@resend.dev` (the component allows labels matching
   `[a-zA-Z0-9_-]*`).

## Notes

- Use `idempotencyKey` (e.g. `order-confirmation:<orderId>`) for emails a retry or a re-fired flow could enqueue
  twice.
- Attachments and anything the batch endpoint can't do: `sendEmailManually` (see the README).
- Domain verification is done in Resend exactly as in [resend.md](resend.md).
