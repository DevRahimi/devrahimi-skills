# Resend (`email.provider: resend`, backend not Convex)

On Convex, use [convex-resend.md](convex-resend.md) instead.

Sources to re-check at run time:

- Node.js SDK and sending: https://resend.com/docs/send-with-nodejs
- Domains: https://resend.com/docs/dashboard/domains/introduction
- Test addresses: https://resend.com/docs/dashboard/emails/send-test-emails
- Idempotency keys: https://resend.com/docs/dashboard/emails/idempotency-keys
- Webhooks: https://resend.com/docs/webhooks/introduction and https://resend.com/docs/webhooks/verify-webhooks-requests
- Pricing (for `docs/stack.md`): https://resend.com/pricing

## Facts (checked 2026-12-02)

| Item | Value |
|---|---|
| Package | `resend` (6.x at the time of checking) |
| Client | `new Resend(apiKey)` |
| Send | `const { data, error } = await resend.emails.send({ from, to, subject, html, text, replyTo? }, { idempotencyKey? })`; check `error` before using `data.id` |
| React templates | The SDK accepts `react:` but needs the optional peer `@react-email/render`. With React Email 6, render yourself with `render` from `react-email` and pass `html` and `text` instead (provider-independent) |
| Without a domain | `onboarding@resend.dev` can only send to the account owner's own address (403 `validation_error` otherwise) |
| Domain verification | Add the DKIM and SPF records (TXT, MX/CNAME) shown on the domain's Records tab exactly; don't proxy CNAMEs (e.g. Cloudflare's orange cloud) |
| Test addresses | `delivered@resend.dev`, `bounced@resend.dev`, `complained@resend.dev`, `suppressed@resend.dev`; labels allowed (`delivered+user1@resend.dev`) |
| Webhooks | Signed with Svix headers `svix-id`, `svix-timestamp`, `svix-signature`. Verify with `resend.webhooks.verify({ payload, headers: { id, timestamp, signature }, webhookSecret })` on the **raw** body; it throws when invalid |
| Events | `email.sent`, `email.delivered`, `email.bounced`, `email.complained`, and more (see the webhooks docs) |

## Env (`.env.schema` of the sending app)

```env
# Resend API key. Unset in local dev = emails are logged, not sent.
# @sensitive @optional
RESEND_API_KEY=

# Signing secret of the Resend webhook endpoint
# @sensitive @optional
RESEND_WEBHOOK_SECRET=

# Verified sender, e.g. "Example App <hello@mail.example-app.com>"
EMAIL_FROM=
```

Make `RESEND_API_KEY` and `RESEND_WEBHOOK_SECRET` required for production (check Varlock's docs for per-environment
requirements). Read them through the generated env module.

## Steps

1. Install in the sending app: `pnpm --filter <app> add resend`.
2. Send module (server-only, a `.tsx` file), sketch:

   ```tsx
   import { Resend } from "resend";
   import { render, toPlainText } from "react-email";
   import { ENV } from "varlock/env";
   import VerifyEmail from "@example-app/email/verify-email"; // see react-email.md

   const resend = ENV.RESEND_API_KEY ? new Resend(ENV.RESEND_API_KEY) : null;

   export async function sendVerifyEmail(to: string, url: string, userId: string) {
     const html = await render(<VerifyEmail url={url} />);
     const text = toPlainText(html);
     const subject = "Confirm your email";
     if (!resend) {
       // dev: log instead of sending (use the project's logger)
       return;
     }
     const { error } = await resend.emails.send(
       { from: ENV.EMAIL_FROM, to, subject, html, text },
       { idempotencyKey: `verify-email/${userId}` },
     );
     if (error) {
       // throw the project's AppError with code EMAIL_SEND_FAILED; log error.message
     }
   }
   ```

   Adjust the env import to the project's generated module and the logging/error calls to `stack-logging`'s.
3. Domain: add the sending domain in the Resend dashboard (a subdomain such as `mail.` keeps reputation separate),
   give the person the DNS records, wait for "verified".
4. Webhook: a POST route (TanStack Start server route, Next.js route handler, or Hono route) that reads
   `await request.text()`, verifies with `resend.webhooks.verify`, returns 400 on failure, and handles
   `email.bounced` / `email.complained` by marking the address as not sendable. Register the URL in the dashboard
   with those events; store the signing secret as `RESEND_WEBHOOK_SECRET`.
5. Tests and local runs use the `@resend.dev` test addresses, never real people.

## Notes

- Batch sending (`resend.batch.send`) exists for many emails at once; check limits in the docs before using it.
- Resend publishes an agent skill and an MCP server; propose them through `stack-advisor` if wanted, don't install
  them here.
