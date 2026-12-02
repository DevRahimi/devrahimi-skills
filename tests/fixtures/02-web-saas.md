# 02: Web SaaS product

## Brief

> I'm building a booking tool for small fitness studios: studios list classes, members book spots, everyone gets
> confirmation and reminder emails, and studios upload a logo and class photos. Studios have a few staff accounts
> each. Web only for now. Real product. Name: classbook.

## Answers

| Question | Answer |
|---|---|
| Proof of concept or product? | Product |
| Sign in? Teams? | Yes; studios have staff (organizations); members sign in with email or Google |
| Live updates? | Nice to have: staff see bookings appear without refreshing |
| Relational data / reporting? | Some reporting per studio (attendance per month) |
| Email volume | ~20k/month at launch, maybe 300k/month later |
| Uploads | Images, a few MB each, viewed often on public class pages |
| AI | No |
| Budget | $20–50/month at launch is fine |
| UI | Mostly forms, tables, calendars |

## Expected

**Fixed:** pnpm, Turborepo, TanStack Start, Zod, Varlock, Oxlint + Oxfmt via Ultracite, Vercel, evlog.

**Discussed (each with a comparison table and a question):** data (Convex vs Postgres options; live updates and
reporting both matter, so either can be argued, with reasons), auth (Better Auth vs Clerk; organizations are needed),
email (Resend vs SES at the stated volumes), storage (R2 favoured by frequent public reads; UploadThing for speed),
web UI (registry favoured: forms, tables, calendars), log destination.

**Not raised / `not-needed`:** native, AI, Effect (unless the advisor gives a reason). API layer: built-in backend
(no second client, no public API).

**Priced:** data, email, storage, log destination. Hosting only if the advisor gives a reason to compare.

**Design skills:** asked about; impeccable suggested as the fit (product UI).

**Expected decisions (shape):**

```yaml
project: { tier: product, platforms: [web] }
decisions:
  backend: [framework-routes]   # or [convex] if Convex is chosen
  api: none
  auth: better-auth             # or clerk; with organizations either way
  email: { provider: resend or ses, templates: react-email }
  storage: { provider: r2 }     # or another with a stated reason
  web-ui: { approach: registry, registry: "@devrahimi-cn" }
  native: not-needed
  ai: not-needed
```
