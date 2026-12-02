---
name: stack-ai
description: Adds AI features with the AI SDK - text generation, streaming chat, tool calling, structured output, embeddings - through the Vercel AI Gateway or direct provider packages, with streaming routes in TanStack Start, Next.js or Hono, keys in Varlock, auth and rate limits on every AI route, masked errors, and evlog usage logging. Use when adding AI, an LLM, a chatbot or assistant, useChat, generateText or streamText, tools or agents, structured or JSON output from a model, embeddings, choosing models or a provider, AI Gateway setup, or when AI costs, keys or streamed errors need handling.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# AI features

Sets up the AI SDK in the project: provider access, where model calls run, streaming routes, and the rules that keep
keys, costs and errors under control. API details come from the AI SDK docs or the vendor `ai-sdk` skill; this skill
holds the decisions and wiring. It leaves auth to `stack-auth`, keys to `stack-env`, the error type and logging to
`stack-logging`, and UI to `stack-ui-web`.

| File | Use |
|---|---|
| [ai-sdk.md](references/ai-sdk.md) | Versions, gateway vs direct, calls, tools, structured output, errors, cost |
| [streaming-routes.md](references/streaming-routes.md) | Chat and streaming endpoints per framework, and the client side |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.ai`, `decisions.web`, `decisions.backend`,
   `decisions.api`, `decisions.auth`, `decisions.logging`, `decisions.validation`, `decisions.hosting`, `layout`.
2. Key missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison method).
   Key is `not-needed` → confirm with the person before adding it.
3. Check the current official docs before writing code: <https://ai-sdk.dev/docs> (or Context7). If the vendor
   `ai-sdk` skill (`vercel/ai`) is installed, use it for API details; if not, it goes on `stack-advisor`'s list of
   skills to approve. Model ids, prices and limits change often: look them up at run time.
4. Check the major: `pnpm view ai dist-tags`. `ai` 7 (current when checked, 2026-12-02) needs Node 22+ and ESM.

## Steps

1. **Install** in the app whose server code makes the calls: `pnpm add ai`, plus `@ai-sdk/react` where a React UI
   streams, plus `@ai-sdk/<provider>` only for `access: direct`. Shared across packages → pnpm catalog.
2. **Keys**: declare `AI_GATEWAY_API_KEY` (gateway) or each provider's key (direct) in that app's `.env.schema` as
   sensitive, run `pnpm env:generate`, ask the person for values, hand the list to `stack-deploy`. On Vercel the
   gateway can use OIDC instead of a key; still declare the key for local development.
3. **Provider and models module** (`src/server/ai/`): `provider.ts` creates the gateway or provider instance with the
   key from the env module; `models.ts` names each model the app uses by purpose (`chat`, `summarize`). Server-only
   (`.server.ts` suffix or a server-only folder).
4. **First feature**:
   - streaming chat → a route per [streaming-routes.md](references/streaming-routes.md) and `useChat` on the client;
   - one-shot generation or structured output → a `POST` server function (or procedure, or Convex action) that
     calls `generateText`, following the data rules in `docs/data-and-server.md`.
5. **Guards** on every AI entry point: session check, per-user rate limit, bounded input, `abortSignal`,
   `maxOutputTokens`, masked stream errors ([ai-sdk.md](references/ai-sdk.md#errors)).
6. **Logging** (`logging.lib: evlog`): wrap models with evlog's AI logger so tokens, tools and timings land on the
   request's event (`stack-logging`, wide-events.md). Add a cost map only with prices looked up today.
7. **Docs**: add AI routes and the provider module to the paths listed for `docs/data-and-server.md` in `AGENTS.md`,
   and a short "AI" section to that document (where calls live, guards, models module).

## Rules

- Model calls and keys stay on the server. Client code never imports a provider package or reads an AI key.
- Model ids come from the models module; changing a model is one line.
- Tools act as the signed-in user from the request, never as a user named in model input, and reuse the data layer.
- Tools that change data or spend money require approval (`toolApproval`).
- Stream and tool errors shown to people go through `messageOf`; raw provider errors stay in the logs.
- Every AI route: auth, rate limit, bounded input, output token cap.
- Validate model output (structured or not) before saving it or acting on it.
- No prompts or completions in logs unless the person opts in, and never with personal data.

## Check

| Command or action | Passing looks like |
|---|---|
| `pnpm check-types`, lint and format check, `pnpm build` | pass |
| search client code for `@ai-sdk/` provider imports and AI key names | none (only `@ai-sdk/react` and `ai` types/transport) |
| `dev`, use the feature signed in | streams or returns a result; the evlog event shows `ai` usage when logging is on |
| same route signed out, or with an oversized body | `401` / validation error, no model call |
| close the tab mid-stream | the server log shows the call aborted |
| force a provider error (bad key in dev) | the UI shows the masked message; the log has the real error |

Fix failures before reporting done.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.ai: { sdk: ai-sdk, access: gateway | direct }`.
- Section `## AI`: access choice and why, models in use, cost notes with the date checked, limits set (rate limit,
  token caps, budget), when to revisit.
- A dated line under `## Changes`, e.g. `- YYYY-MM-DD: AI set up by stack-ai (ai-sdk 7 via AI Gateway, chat route).`
