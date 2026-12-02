# Catalog

The usual stack, what is fixed, and how each open area is decided. Values use the spellings in `vocabulary.md`.

## Fixed defaults

Use these without discussion. Change one only when the project gives a concrete reason, and say what the reason is.

| Area | Default | Reason to change |
|---|---|---|
| Package manager | `pnpm` | none |
| Monorepo | `turborepo`, layout in `stack-scaffold/references/layout.md` | none |
| Web framework | `tanstack-start` | `nextjs` when the project depends on something Next.js does better or only Next.js has (e.g. a Next-only library, a team standard, heavy static marketing content with ISR) |
| Validation | `zod` | `arktype` for hot validation paths or a strong preference; `effect-schema` when Effect is adopted |
| Env | `varlock` | none |
| Lint and format | `oxlint-oxfmt` via `ultracite`, `lefthook` hooks | `biome` or `eslint-prettier` when a needed rule or plugin only exists there |
| Hosting | Vercel | see Hosting below |
| Logging | `evlog` wherever the project owns server code | not available for the backend (Convex, native-only) |
| Data fetching | `tanstack-query` (`convex-tanstack-query` or `convex` on Convex) | none |
| Forms | `tanstack-form` | not-needed when there are no forms |

## Leans by project tier

| Area | `poc` | `product` |
|---|---|---|
| Data | Lean: SQLite (file) or Docker Postgres, both with Drizzle | **No default.** Discuss every time. |

A lean is the first suggestion, still open to the person.

## Always discussed

Only raise an area the project needs. For each one, follow `evaluate.md`.

### Hosting

Vercel unless something points elsewhere. Compare (with live prices, frontend and backend priced separately) when:

- the app serves a lot of files, downloads or bandwidth
- many requests, long-running work, or websockets
- the budget is tight
- other parts are already on Cloudflare (R2, D1)
- the person asks

| Option | Notes |
|---|---|
| Vercel | Default. Neon and Supabase can be added through the Vercel Marketplace. |
| Cloudflare | Workers pricing; pairs with R2 and D1. TanStack Start needs its Cloudflare deploy target. |
| Netlify | Only when asked or clearly better. |

Native apps: `eas` (Expo Application Services) or `local-builds`.

### Data

| Option | Fits when | Watch out for |
|---|---|---|
| Convex | Reactive or realtime data, collaboration, wanting backend functions, scheduling and file storage in one place | Lock-in; its own query model |
| Postgres + Drizzle, Neon in production | Relational data, SQL, reporting; serverless with branching for previews | Connection handling on serverless (use the provider's driver) |
| Postgres + Drizzle, Supabase in production | Postgres plus optional Supabase extras (auth, storage, realtime, RLS) | Its auth and storage are separate decisions; don't adopt them by default |
| SQLite + Drizzle (file, Turso, D1) | Small apps, local-first, proofs of concept, Cloudflare (D1) | Write concurrency, fewer hosted options |
| Docker Postgres | Local development for any Postgres choice | Not a production option by itself |

Supabase's database, auth and storage are three separate decisions. Choosing its database never implies the others.

### Auth

| Option | Fits when | Watch out for |
|---|---|---|
| `better-auth` | Wanting auth inside the app, no per-user cost, full control; works with Drizzle and with Convex (adapter) | More to look after (emails, sessions, plugins) |
| `clerk` | Hosted sign-in UI, organizations, user management out of the box; good with Convex and Expo | Per-user cost at scale; vendor lock-in |
| `supabase-auth` | Supabase Postgres with row-level security keyed to the signed-in user | Little advantage if all data access goes through Drizzle on the server |

### Backend and API layer

Built-in backend first. The default answer to "do we need more?" is no.

1. **Is the built-in backend enough?** Convex functions, TanStack Start server functions and server routes, Next.js
   route handlers and server actions.
2. **Is a typed RPC layer needed (`orpc` or `trpc`)?** It doesn't need a separate server; both run inside Start or
   Next.js routes. Reasons:
   - an Expo app needs a typed client for a non-Convex backend
   - a public API with an OpenAPI spec (points to `orpc`)
   - several frontends share one API
3. **Is a separate Hono server needed (`hono` in `backend`)?** Reasons:
   - it must be deployed or scaled separately
   - long-running work or websockets the framework runtime doesn't suit
   - webhooks or a public API kept apart from the web app

Name the reasons that apply. If none do, say so and stay with the built-in backend.

### Email

No default.

| Option | Fits when |
|---|---|
| Resend (+ React Email) | Fastest setup, good developer experience, low to moderate volume |
| Amazon SES | Lowest cost at volume, already on AWS; more setup (domain verification, sandbox exit) |
| Convex Resend component | On Convex and choosing Resend |
| Others | When clearly better for the project (mark off-list) |

React Email is independent of the provider: templates survive a provider change. Live prices.

### Storage

No default.

| Option | Fits when |
|---|---|
| Cloudflare R2 | Public or heavily downloaded files (no egress fees), S3-compatible API |
| UploadThing | Fastest ready-made upload flow with UI pieces |
| Supabase Storage | Already on Supabase and wanting its policies |
| Convex file storage | On Convex, moderate file sizes and volume |
| Others | When clearly better (mark off-list) |

Live prices.

### Web UI

| Approach | Fits when |
|---|---|
| `registry` (`@devrahimi-cn`, shadcn + Tailwind) | Many standard controls: forms, tables, dialogs, menus. Fastest; accessibility handled. |
| `tailwind` | Custom design, utility classes wanted, few complex widgets |
| `bespoke` | Highly visual or editorial sites, distinctive design |

Weigh: kind of UI, how distinctive it must be, accessibility work (without the registry, dialogs, menus, comboboxes
and focus handling are built and tested by hand), setup speed. Mixing is allowed when it fits: bespoke visuals with a
few registry components for the hard interactive pieces. For `bespoke`, decide `css` (`css-modules` or `plain-css`).

### Native

Expo for any native app (`native: expo`). Native UI has no default:

| Option | Fits when |
|---|---|
| `heroui-native` | Wanting a ready component set; pairs with HeroUI on web for a shared look |
| `unistyles` | Custom design system with typed themes and variants |
| `uniwind` | Wanting Tailwind classes in React Native |

A shared look across web and native can also come from shared design tokens rather than one UI library.

### Lint and format

Exactly one set per project, never mixed.

| Set | Lint | Format |
|---|---|---|
| `oxlint-oxfmt` (default) | oxlint | oxfmt |
| `biome` | biome | biome |
| `eslint-prettier` | eslint | prettier |

Rules that only exist as ESLint plugins (Convex's, `eslint-config-expo`) load through Oxlint's JS plugin support, or
are skipped. Never add ESLint next to Oxlint or Biome.

### Validation

Zod by default (AI SDK, TanStack Form and Better Auth accept it directly). ArkType for speed or developer experience;
Effect Schema if Effect is used. One per project. On Convex, Convex's own validators at the function boundary.

### Effect

Not used by default. Suggest it when the backend has a lot of business logic, error handling, retries or concurrency.
`scope: server` keeps it out of UI code; `scope: full` only on request.

### AI

AI SDK. Discuss provider access when AI is in scope: `gateway` (Vercel AI Gateway: one key, many models, fallbacks)
or `direct` (provider SDK keys). Gateway is the usual choice on Vercel.

### Log destination

`none` (host's logs) is fine for a proof of concept. Otherwise Axiom, Sentry, PostHog, Better Stack or OTLP. These
bill by volume: live prices.

## Design skills

For any project with a UI, ask whether to add these to the project (they're installed globally already):

| Skill | Fits |
|---|---|
| `Leonxlnx/taste-skill` | Marketing and landing pages |
| `pbakaus/impeccable` | Product UI: dashboards, app screens |
| `emilkowalski/skills` | Interaction and motion polish, either kind |

A project copy matters only for other people or cloud agents working on the repo; locally it duplicates the global one.
