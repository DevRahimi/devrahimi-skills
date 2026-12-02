# Convex HTTP actions

For `backend` containing `convex` when something outside the app must call in: webhooks (payments, Clerk, email
events), a small public endpoint, or auth handlers mounted by a Convex component. App clients keep using Convex
queries and mutations, not HTTP. Docs: <https://docs.convex.dev/functions/http-actions>,
<https://docs.convex.dev/auth/database-auth> (webhook example). Facts below checked 2026-12-02.

## Setup

`packages/backend/convex/http.ts` (this exact name):

```ts
import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

const http = httpRouter();

http.route({
  path: "/webhooks/<sender>",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    // 1. verify signature  2. parse + validate  3. ctx.runMutation(internal.<kind>.<fn>, args)
    return new Response(null, { status: 200 });
  }),
});

export default http;
```

- URL: `https://<deployment>.convex.site/<path>` (`.site`, not `.cloud`). Register that URL with the sender, one per
  deployment (dev, preview, production).
- Components may register their own routes here (Better Auth's `authComponent.registerRoutes(http, createAuth)`).
- `pathPrefix` for a group of routes; `defineApp({ httpPrefix })` namespaces all app routes (newer convex versions).

## Webhooks

1. Read the raw body once (`await request.text()`) and verify the signature before parsing, with the sender's
   library (for example `svix`'s `Webhook(secret).verify(body, headers)` for Clerk and others). Reject with 400 on
   failure.
2. Signing secret: a Convex deployment env var (`convex env set`), read through typed `env` or `process.env` as
   `stack-db`'s `convex.md` describes.
3. Validate the payload fields you use (bounds included), then call an **internal** mutation or action. Keep the
   logic there; the HTTP action stays thin.
4. Make the handler idempotent: senders retry. Store the event id and skip duplicates.
5. Return 2xx quickly; schedule slow work with `ctx.scheduler.runAfter(0, internal…)`.

## Public endpoints

- Add CORS headers yourself, including an `OPTIONS` route, for browser callers on other origins.
- Authenticate with a bearer token (`ctx.auth.getUserIdentity()` throws in HTTP actions when the token is invalid) or
  an API key compared in constant time.
- Limits: request bodies up to 20 MiB, responses up to 100 MiB, no Node APIs (checked 2026-12-02). Larger uploads go
  through Convex file storage upload URLs.

Re-check at run time: limits, `httpPrefix`, typed env support.
