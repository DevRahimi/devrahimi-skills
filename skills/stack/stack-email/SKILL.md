---
name: stack-email
description: Sets up transactional email from docs/stack.md - Resend, Amazon SES (SESv2), or the Convex Resend component - with React Email templates, domain verification, webhooks for bounces and complaints, env vars in Varlock, and safe local development without a provider key. Use when the app needs to send email (sign-up verification, password reset, magic links, invites, receipts, notifications), when choosing or wiring an email provider, adding email templates, or handling email webhooks.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Email

Sets up sending email from server code with the provider in `decisions.email` (the `email` key), each set up
directly from its own docs. There is no default provider and no shared adapter: the project gets one small send
module written for its provider. Auth emails (verification, reset, magic links) are triggered by `stack-auth` and sent
through this module.

| Reference | Use |
|---|---|
| [resend.md](references/resend.md) | `provider: resend` on a non-Convex backend |
| [ses.md](references/ses.md) | `provider: ses` |
| [convex-resend.md](references/convex-resend.md) | `provider: resend` when `backend` has `convex` (the `@convex-dev/resend` component) |
| [react-email.md](references/react-email.md) | `templates: react-email`: where templates live, preview server, rendering |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.email` (`provider`, `templates`),
   `decisions.backend`, `decisions.auth`, `decisions.logging`, `layout`.
2. `email` missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison method,
   with live prices). `email: not-needed` → confirm with the person before adding email.
3. Check the current official docs for the chosen provider before writing code (Context7, or the URLs in its
   reference). SDK method names, package names and limits change.
4. Find out the sending domain (e.g. `mail.example-app.com`) and who controls its DNS. Domain verification needs DNS
   records the person adds.

## Steps

1. **Decide where the send code lives** from `backend`:

   | `backend` | Send module |
   |---|---|
   | `framework-routes` | A server-only module in the web app, e.g. `apps/web/src/server/email.ts` |
   | `hono` | `apps/server/src/email.ts` |
   | `convex` | `packages/backend/convex/` (see [convex-resend.md](references/convex-resend.md), or an action for SES) |

2. **Templates**: with `templates: react-email`, set them up first ([react-email.md](references/react-email.md)).
   Every email has a subject, an HTML body and a plain-text body.
3. **Env**: declare the provider's variables in the `.env.schema` of the app or package that sends (secrets marked
   `@sensitive`), plus `EMAIL_FROM` (a verified sender, e.g. `Example App <hello@mail.example-app.com>`). On Convex,
   set them as Convex deployment env vars instead.
4. **Provider wiring**: follow the provider's reference: client, sending, domain verification, webhooks.
5. **Send module**: one exported function per kind of email (`sendVerifyEmail`, `sendInvite`, …) that renders the
   template and calls the provider. No generic "email service" layer above the provider SDK.
6. **Local development**: when the provider key is not set, the send module logs the email (recipient, subject, text
   body, and any link in it) through the project's logger instead of sending. Production must fail to start without
   the key (mark it required for production in `.env.schema`).
7. **Webhooks** for bounces and complaints: verify the signature on the raw body, record the event, stop sending to
   addresses that hard-bounced or complained.
8. **Auth hand-off**: if `stack-auth` needs emails, give it the send functions; it wires them into the auth
   library's hooks.
9. Run the Check section.

## Rules

- **Send only from server code.** Never import the provider SDK or its key in browser or native code.
- **Never reveal whether an address has an account.** Endpoints that send email to a typed-in address (reset,
  magic link, invite) answer the same way whether or not the address exists or the send failed. Log the failure
  server-side.
- **Errors**: provider failures become the project's `AppError` (from `stack-logging`) with a `code` such as
  `EMAIL_SEND_FAILED`; the person sees a generic message, the log gets the provider's error.
- **Idempotency**: emails triggered by retries or webhooks use the provider's idempotency key (Resend) or a sent
  record in the database, so retries don't send twice.
- **No email in the request path when it can wait.** Long sends or batches go to a queue or background job where the
  stack has one (Convex component, scheduled function).
- **From addresses** use the verified domain. Set `reply-to` when replies should reach a person.
- **Plain text** alongside HTML, always.
- **Env through Varlock**, read through the generated env module, never `process.env`.
- **Logging** through evlog where `decisions.logging` uses it: log the send attempt (template, provider message id),
  never the full body or secrets in links.

## Check

Fix failures before reporting done:

1. `pnpm check-types`, the lint/format check, and `pnpm build` pass.
2. With no provider key set, trigger an email in dev (e.g. sign-up): it is logged, not sent, and the flow continues.
3. With a key set, send to the provider's test address (Resend: `delivered@resend.dev`; SES: the mailbox simulator,
   `success@simulator.amazonses.com`) and confirm the provider accepted it.
4. Trigger the bounce test address (Resend `bounced@resend.dev`, SES `bounce@simulator.amazonses.com`) and confirm the
   webhook (or SES event destination) recorded it.
5. Request a password reset for an address with no account: same response and timing class as for a real account.
6. Open each template in the React Email preview server and check the plain-text version.
7. `grep` the client bundle output for the provider key name: it must not appear.

## Record

Ask before changing `docs/stack.md`, then:

1. YAML: `email: { provider: resend, templates: react-email }` (or `ses`; `templates: none`).
2. Section `## Email: <provider>`: why, what else was considered, cost (with the date checked), sending domain,
   where templates live, webhook URL, when to revisit (volume, price).
3. A dated line under `## Changes`, e.g. `- 2026-12-02: email set up with Resend and React Email (stack-email).`
