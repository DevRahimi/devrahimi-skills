# Streaming routes per framework

Where a chat or streaming endpoint lives and how the client reaches it. Checked 2026-12-02 against `ai` 7.0 (its
TanStack Start and Next.js getting-started guides). Check the current guide for the framework before writing code:
<https://ai-sdk.dev/docs/getting-started>.

## Server side, every framework

The same steps inside the route:

1. Check the session; reject with `401` when signed out. Apply the per-user rate limit.
2. Parse and validate the body (`messages: UIMessage[]` plus any ids), with bounds.
3. `const result = streamText({ model, instructions, messages: await convertToModelMessages(messages), tools,
   abortSignal: request.signal, maxOutputTokens })`.
4. Return `createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream, onError }) })`
   (`onError` returns `messageOf(...)`, see [ai-sdk.md](ai-sdk.md#errors)).
5. Saving the conversation: in the `onEnd` callback of `toUIMessageStream` (it receives the full `UIMessage[]`), and
   call `result.consumeStream()` (not awaited) so the answer is saved even when the client disconnects.

## TanStack Start

A server route, not a server function (it streams a `Response`):

```ts
// src/routes/api/chat.ts
export const Route = createFileRoute('/api/chat')({
  server: {
    handlers: {
      POST: async ({ request }) => { /* steps 1–4 */ },
    },
  },
})
```

- Auth: the request middleware or a session helper from `stack-auth`; server-route middleware goes in
  `server.middleware`.
- With evlog, the route's wide event is `useRequest().context.log` (`stack-logging`, evlog-tanstack-start.md).
- One-shot calls (summaries, classification, structured output) that the UI awaits can be ordinary `POST` server
  functions returning the result, with the usual data rules; only streams need a server route.

## Next.js

A route handler, `app/api/chat/route.ts`, `export const POST = withEvlog(async (request) => { … })` when evlog is on.
Long answers can outlast the host's default function duration: check the host's current limit and raise it for this
route (on Vercel, the route segment's `maxDuration` export) when needed.

## Hono

`app.post('/api/chat', async (c) => { … return createUIMessageStreamResponse(…) })` in `apps/server`. The web app
calls it cross-origin: set CORS for the web origin only, and send credentials the way `stack-auth` sets up.

## Convex

Model calls run in Convex actions (they can call external APIs); keys live in Convex's environment variables. For
streamed chat, check Convex's current AI guidance (its Agent component or HTTP actions) before choosing.

## Client

- React: `useChat` from `@ai-sdk/react` with `transport: new DefaultChatTransport({ api: '/api/chat' })` (from `ai`);
  `sendMessage({ text })`; render `message.parts` (text parts, `tool-<name>` parts), not a single `content` string.
- Show `status` (submitted, streaming) and a stop button (`stop()`); show `error` with the masked message and a retry.
- Expo: follow the AI SDK's Expo guide (it uses `expo/fetch` for streaming); the route lives in the web app or
  `apps/server`, never in the app binary.
- Nothing in client code imports a provider package or reads an AI key.
