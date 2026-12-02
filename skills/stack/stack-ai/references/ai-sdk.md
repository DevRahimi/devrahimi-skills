# AI SDK: versions, access and core rules

Checked 2026-12-02 against `ai` 7.0 and `@ai-sdk/react` 4.0 (npm `latest`), using the docs shipped in the `ai`
package and <https://ai-sdk.dev/docs>. The `ai-sdk` skill from `vercel/ai` (`pnpm dlx skills add vercel/ai --skill
ai-sdk`, approved through `stack-advisor`'s list) or Context7 covers API details; this file holds the project rules.

Contents: [Versions](#versions) · [Access](#access) · [Calls](#calls) · [Tools](#tools) ·
[Structured output](#structured-output) · [Errors](#errors) · [Cost and limits](#cost-and-limits)

## Versions

- `ai` 7 is the current major (6 and 5 stay on the `ai-v6` / `ai-v5` tags). It needs Node 22+ and is ESM-only. Check
  `pnpm view ai dist-tags` and the project's Node version before installing.
- Install `ai` and, for React UIs, `@ai-sdk/react` (major numbers differ from `ai`; install both at `latest`). Provider
  packages only with `access: direct`.
- v7 renames to know when reading older examples: `system` → `instructions`, `stepCountIs` → `isStepCount`,
  `experimental_output` → `output`, `fullStream` → `stream`, `onFinish` → `onEnd`, `experimental_telemetry` →
  `telemetry`, `totalUsage` → `usage` (now summed over all steps). Result helpers such as
  `result.toUIMessageStreamResponse()` are deprecated in favour of top-level `toUIMessageStream` and
  `createUIMessageStreamResponse`. OpenTelemetry moved to `@ai-sdk/otel`. System messages inside `messages` are
  rejected unless `allowSystemInMessages: true`. Full list: <https://ai-sdk.dev/docs/migration-guides/migration-guide-7-0>.

## Access

`decisions.ai.access`:

| | `gateway` | `direct` |
|---|---|---|
| Models | Plain `"provider/model"` strings (`model: 'anthropic/<model>'`); the global default provider is the Vercel AI Gateway | Provider instances (`anthropic('<model>')`) from `@ai-sdk/<provider>` packages |
| Keys | One: `AI_GATEWAY_API_KEY`; on Vercel deployments OIDC can authenticate without a key | One per provider (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, …) |
| Extras | Fallbacks, budgets and usage in one dashboard | Provider-specific features first; no gateway fee or dependency |
| Package | Included in `ai` (`gateway`, `createGateway`) | `pnpm add @ai-sdk/<provider>` |

- Declare the key(s) in the `.env.schema` of the app that makes the calls, sensitive (`stack-env`). Pass them
  explicitly from the env module: `createGateway({ apiKey: ENV.AI_GATEWAY_API_KEY })` or
  `createAnthropic({ apiKey: ENV.ANTHROPIC_API_KEY })`. An explicit key wins over the variable and OIDC.
- Model ids live in one server module (`src/server/ai/models.ts`: `export const models = { chat: '…', summarize: '…' }`)
  so a model change is one line. Look up current model ids at run time; never hard-code them in prompts or UI.
- Changing the global default provider (`globalThis.AI_SDK_DEFAULT_PROVIDER`) is possible but hides which provider
  runs; prefer explicit instances.

## Calls

| Need | Function |
|---|---|
| One answer, server-side work | `generateText` |
| Answer streamed to a UI | `streamText`, returned from a route ([streaming-routes.md](streaming-routes.md)) |
| Typed data | `generateText` / `streamText` with `output: Output.object({ schema })` |
| Embeddings | `embed`, `embedMany` |
| Multi-step tool use | `stopWhen: isStepCount(n)` on `generateText` / `streamText`, or the SDK's agent classes |

- Provider calls run only on the server: server functions, server routes, route handlers, Hono, Convex actions. Never
  import a provider or a key into client code; the browser talks to the app's own route.
- Pass `abortSignal` (the request's signal) so a closed tab stops the model call.
- `instructions` holds the system prompt; user text never goes into it.
- Validate the request body with the project's schema, with bounds (message count, message length, attachment size).
- Every AI route has the auth check and a per-user rate limit; models are paid per token.
- With evlog, wrap the model with `createAILogger(log).wrap(model)` so usage lands on the request's event
  (`stack-logging`, wide-events.md).

## Tools

- `tool({ description, inputSchema, execute })`; `inputSchema` uses the project's validation library (Zod and other
  Standard Schema libraries, or `jsonSchema`).
- `execute` runs as the signed-in user: take the user from the request context, never from model input. Reuse the
  data layer (`<kind>.server.ts` functions); no direct database calls in tools.
- Tools that change data or cost money need approval (`toolApproval` in v7; `needsApproval` is deprecated).
- Keep tool output small and free of secrets; it goes back to the model and, in chat UIs, to the browser.

## Structured output

`Output.object({ schema })` (also `Output.array`, `Output.choice`, `Output.json`, `Output.text`) on `generateText` /
`streamText`; read `result.output`. Validate again before saving anything the model produced.

## Errors

- Stream errors reach the client as "An error occurred." by default. A custom `onError` on `toUIMessageStream` returns
  `messageOf(error, 'The assistant is unavailable right now.')` (`stack-logging`), never `error.toString()`.
- Failed tool calls send their error text to the client (it goes back to the model on the next turn): keep details
  out of tool errors, or set `redactToolErrors: true` on `toUIMessageStream`.
- Rate limits and provider outages: catch on the server, log, and answer with an app error (`code: 'ai.UNAVAILABLE'`,
  status 503) so the UI can say so.

## Cost and limits

Prices, rate limits and context sizes change often: look them up at run time on the provider's or AI Gateway's
pricing page and note the date in `docs/stack.md`. In code: set `maxOutputTokens` per call, cap conversation length
sent to the model, rate-limit per user, and set a budget in the gateway or provider dashboard.
