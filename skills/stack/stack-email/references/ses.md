# Amazon SES (`email.provider: ses`)

Cheapest at volume, more setup: a verified domain, leaving the sandbox, and event publishing for bounces.

Sources to re-check at run time:

- SESv2 `SendEmailCommand`: https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/sesv2/command/SendEmailCommand/
- Domain identities and Easy DKIM: https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html and
  https://docs.aws.amazon.com/ses/latest/dg/send-email-authentication-dkim-easy.html
- Sandbox and production access: https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html
- Mailbox simulator: https://docs.aws.amazon.com/ses/latest/dg/send-an-email-from-console.html
- Configuration sets and event publishing: https://docs.aws.amazon.com/ses/latest/dg/using-configuration-sets.html
- Pricing: https://aws.amazon.com/ses/pricing/

## Facts (checked 2026-12-02)

| Item | Value |
|---|---|
| Package | `@aws-sdk/client-sesv2` (SES API v2; not the older `@aws-sdk/client-ses`) |
| Send | `new SESv2Client({ region })`, then `client.send(new SendEmailCommand({ FromEmailAddress, Destination: { ToAddresses }, ReplyToAddresses?, Content: { Simple: { Subject: { Data }, Body: { Html: { Data }, Text: { Data } } } }, ConfigurationSetName?, EmailTags? }))`; returns `MessageId` |
| Templates | Render React Email to HTML and text with `render` / `toPlainText` from `react-email` (React Email 6 moved rendering into `react-email`; `@react-email/render` is still published) |
| Sandbox | New accounts, **per region**: send only to verified addresses/domains or the mailbox simulator, 200 messages per 24 hours, 1 message per second |
| Leaving the sandbox | Console (Account dashboard → Request production access) or `aws sesv2 put-account-details --production-access-enabled --mail-type TRANSACTIONAL --website-url <url> …`; initial answer within 96 hours |
| DKIM | Easy DKIM on a domain identity: SES signs with a 2048-bit key by default; add the CNAME records it gives you (Route 53 can add them automatically) |
| Simulator | `success@`, `bounce@`, `ooto@`, `complaint@`, `suppressionlist@simulator.amazonses.com`; works in the sandbox, doesn't count toward quota or reputation (still billed) |
| Bounces/complaints | Through a configuration set with an event destination (SNS, EventBridge, CloudWatch, …), named in `ConfigurationSetName` or set as the identity's default |

## Env (`.env.schema` of the sending app)

```env
# @optional
AWS_REGION=
# Credentials, unless the host provides a role (then leave these out)
# @sensitive @optional
AWS_ACCESS_KEY_ID=
# @sensitive @optional
AWS_SECRET_ACCESS_KEY=
SES_CONFIGURATION_SET=
EMAIL_FROM=
```

Pass the values to the client explicitly from the env module (`region`, `credentials`), so they are declared in the
schema rather than picked up silently. Use an IAM user or role allowed only `ses:SendEmail` (and `ses:SendRawEmail`
if attachments are needed) on the sending identity.

## Steps

1. Install: `pnpm --filter <app> add @aws-sdk/client-sesv2` (add `react-email` per [react-email.md](react-email.md)).
2. In the SES console, in the chosen region: create a domain identity for the sending (sub)domain with Easy DKIM;
   give the person the CNAME records; optionally a custom MAIL FROM domain; add a DMARC record.
3. Create a configuration set with an event destination for bounce and complaint events (SNS to an HTTPS endpoint
   of the app, or EventBridge). The endpoint verifies the message (SNS signature, subscription confirmation) and marks
   addresses as not sendable.
4. Send module: render the template, call `SendEmailCommand`, map failures to the project's `AppError`
   (`EMAIL_SEND_FAILED`); with no credentials or region configured in dev, log the email instead.
5. Test against the mailbox simulator while in the sandbox.
6. Request production access once the domain is verified and bounce handling works; record the date in
   `docs/stack.md`.

## Notes

- SES has no idempotency key on `SendEmail`. For emails that must not repeat, store a sent record (keyed by the
  event that caused it) before or after sending, in a transaction with the work where possible.
- On Convex, call SES from a Node action (`"use node"`) and schedule it from a mutation.
