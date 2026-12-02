# devrahimi-skills: plan

The plan for a public repo of agent skills, installable through [skills.sh](https://skills.sh). The first set of
skills (`stack-*`) starts new projects and adds to existing ones: it interviews or investigates, recommends a tech
stack, records the decisions, then sets the project up.

Status: built 2026-12-02 (all 18 `stack-*` skills). Not yet run end to end on a real project; see section 14.

---

## 1. Principles

1. **Skills hold decisions and wiring, not library docs.** How a library works comes from its own docs, Context7, or
   the vendor's skill. Our skills say what to choose, when, how it connects to the rest of the stack, and how to check
   it works.
2. **No dependency on any scaffolder.** The monorepo layout is ours, written down as a spec. Apps are created with each
   framework's own official CLI.
3. **No bespoke wrappers or adapters.** Each integration is set up directly in the project, following the provider's
   own docs. Patterns (errors, queries, forms) are described as rules; the agent writes the code fresh per project.
4. **Project-agnostic.** No skill, reference, template or example mentions or depends on any existing project. Every
   rule is general and written from official docs and standard practice.
5. **Discuss before deciding.** Only a few things are fixed defaults. Everything else is compared per project and
   decided with the user.
6. **Nothing installed or changed silently.** Skills to install are proposed as a list and approved. Changes to an
   existing project are confirmed one by one; nothing already there is migrated unless asked.
7. **Verify before done.** Every skill ends with checks it runs itself (install, types, lint, build, dev boot).
8. **Works across agents.** Claude Code, Codex and Cursor (all used through T3 Code). Plain `SKILL.md`, no
   agent-specific features required.

---

## 2. The repo

| | |
|---|---|
| Repo | `github.com/DevRahimi/devrahimi-skills` (public) |
| License | MIT |
| Requirements | Node 22+ (the skills CLI needs 22.20+), pnpm |
| Listing | Automatic on skills.sh through anonymous install counts. No submission step. |

### Layout

```
devrahimi-skills/
├─ skills/
│  └─ stack/
│     ├─ stack-advisor/
│     │  ├─ SKILL.md
│     │  └─ references/
│     │     ├─ catalog.md         # options per area, fixed defaults, criteria
│     │     ├─ evaluate.md        # how to compare options, when to look up prices
│     │     ├─ vocabulary.md      # allowed keys and values for docs/stack.md
│     │     ├─ interview.md       # question bank for new projects
│     │     ├─ investigate.md     # what to inspect in an existing project
│     │     └─ stack-md.md        # the docs/stack.md format and rules
│     ├─ stack-scaffold/
│     │  ├─ SKILL.md
│     │  ├─ references/layout.md  # the monorepo spec
│     │  └─ assets/               # root config templates (no pinned versions)
│     ├─ stack-tooling/  stack-env/  stack-db/  stack-auth/  stack-api/
│     ├─ stack-data/  stack-validation/  stack-effect/  stack-logging/
│     ├─ stack-ui-web/  stack-ui-native/  stack-mobile/
│     ├─ stack-email/  stack-storage/  stack-ai/  stack-deploy/
│  └─ <other categories later>/   # nothing added until asked
├─ tests/fixtures/                # made-up project descriptions (section 12)
├─ .github/workflows/validate.yml
├─ README.md
├─ PLAN.md
└─ LICENSE
```

- Category folders are fine: the CLI finds `skills/<category>/<name>/SKILL.md` (up to three levels deep).
- Installed skills land in one flat folder per agent, so **every `name` is unique across the repo** and equals its
  folder name. The `stack-` prefix lets a whole group be installed with a glob.

### SKILL.md rules (Agent Skills spec)

- `name`: 1–64 chars, lowercase letters, digits and single hyphens; matches the folder.
- `description`: 1–1024 chars; says what it does **and when to use it** (this is what the agent matches on).
- `SKILL.md` under 500 lines; detail goes in `references/`, loaded on demand, one level deep.
- `scripts/` only for small, readable helpers. No `curl | sh`, no downloads of executables: skills.sh shows a
  security rating for public skills and the CLI warns before installing flagged ones.

### Install commands

```bash
# Global, once per machine: only the entry points
pnpm dlx skills add DevRahimi/devrahimi-skills --skill stack-advisor --skill stack-scaffold \
  -g -a claude-code -a codex -a cursor

# Per project: done by the advisor after approval (only the layer skills that project uses)
pnpm dlx skills add DevRahimi/devrahimi-skills --skill stack-db --skill stack-auth … \
  -a claude-code -a codex -a cursor

# Everything in the group
pnpm dlx skills add DevRahimi/devrahimi-skills --skill 'stack-*'

# Pin a release
pnpm dlx skills add DevRahimi/devrahimi-skills@v0.1.0 --skill stack-advisor
```

- Claude Code installs into `.claude/skills/`; Codex and Cursor share `.agents/skills/`.
- Project installs are recorded in `skills-lock.json`, which is committed. **It is the only record of which skills a
  project has.** `pnpm dlx skills update` updates; `pnpm dlx skills install` restores from the lock.
- A skill installed mid-session may not be picked up by the running agent. The scaffold therefore reads newly
  installed `SKILL.md` files directly by path instead of relying on the agent to discover them.

### Packs

Packs are made in the skills.sh web UI, are unlisted (anyone with the link can install), and are not versioned. They
are for bundling our skills with other people's into one command. Not needed for our own repo; added after the stack
skills exist (build step 4).

### Upkeep

- **CI** (`validate.yml`): frontmatter present; `name` valid and equal to the folder; `description` within limits;
  `SKILL.md` under 500 lines; names unique across the repo.
- **Releases**: tags. `v0.1.0` once `stack-advisor` and `stack-scaffold` have worked on a real run; `v1.0.0` once
  every `stack-*` skill exists.
- **README**: what each group does and the install commands.
- **Test fixtures**: see section 12.

---

## 3. How the pieces fit

| Layer | Holds | Not |
|---|---|---|
| **Skills** (this repo) | Decisions, criteria, wiring steps, rules, checks, the layout spec, root config templates | Library docs, pinned versions, project code |
| **Official CLIs** | Each app (`@tanstack/start`, `next-app`, `expo-app`), each tool's own setup (`ultracite init`, `evlog init`, `convex`) | |
| **Registry** (`devrahimi-cn.vercel.app`, unchanged) | UI components, hooks, utils, used only when a project chooses it | App foundations, integration adapters, auth forms, layouts |
| **Project docs** (`docs/stack.md`, `docs/data-and-server.md`, `AGENTS.md`) | That project's decisions and rules, kept true as it grows | |

---

## 4. Skills

| Skill | Installed | Does |
|---|---|---|
| `stack-advisor` | global | Interviews (new) or investigates (existing), compares options, writes `docs/stack.md`, proposes skills to install |
| `stack-scaffold` | global | Builds a new project from `docs/stack.md`, in order, then verifies |
| `stack-tooling` | project | One lint/format set via Ultracite, lefthook |
| `stack-env` | project | Varlock: `.env.schema` per app/package, type generation |
| `stack-db` | project | Convex, Postgres (Docker / Neon / Supabase), SQLite, Drizzle |
| `stack-auth` | project | Better Auth, Clerk, Supabase Auth |
| `stack-api` | project | Built-in backend first; Hono, oRPC, tRPC only when justified |
| `stack-data` | project | TanStack Query (and Convex's query integration) rules; writes `docs/data-and-server.md` |
| `stack-validation` | project | Zod (default), ArkType, Effect Schema; exactly one |
| `stack-effect` | project | When and how Effect is used |
| `stack-logging` | project | evlog, error type, where logs are sent |
| `stack-ui-web` | project | Registry, Tailwind only, or bespoke JSX + CSS |
| `stack-ui-native` | project | HeroUI Native, Unistyles, Uniwind, or other |
| `stack-mobile` | project | Expo in the monorepo |
| `stack-email` | project | Provider chosen per project; React Email for templates |
| `stack-storage` | project | Provider chosen per project |
| `stack-ai` | project | AI SDK conventions, provider access |
| `stack-deploy` | project | Hosting setup, env sync from Varlock, preview deployments |

Each layer skill has the same shape:

```
SKILL.md          when to use; read docs/stack.md first; steps; checks
references/       one file per option (e.g. email/resend.md, email/ses.md) with the wiring for that option
```

Every layer skill starts by reading the YAML block of `docs/stack.md`. If a key it needs is missing or `deferred`, it
asks; it never guesses.

---

## 5. stack-advisor

### Modes

**New project (interview)**

1. First question: **proof of concept or real product?** It changes the leans that follow.
2. Ask about the product, not tools: web, mobile or both; realtime or collaboration; multi-tenant; AI features; file
   uploads; email; expected scale; budget sensitivity.
3. Ask a few questions at a time. Skip anything already answered by an earlier answer.
4. Only raise areas the project needs (no email comparison for an app that sends no email).

**Existing project (investigate)**

1. Read `package.json` files and lockfile, `pnpm-workspace.yaml`, `turbo.json`, framework configs,
   `drizzle.config.*` / `convex/`, `.env*` / `.env.schema`, auth setup, lint/format configs, `AGENTS.md`/`CLAUDE.md`,
   `skills-lock.json`, folder layout.
2. Report what is there, what is missing, and what conflicts with these conventions (e.g. two validation libraries,
   two lint toolsets, env read straight from `process.env`).
3. Record what was found under `detected` in `docs/stack.md`.
4. Recommend additions. Migrations are optional and only on request. Each change is confirmed separately.

### Comparing options (`evaluate.md`)

For each area under discussion, one short table, then a recommendation with reasons, then ask.

Criteria, the same every time:

- cost at three sizes: proof of concept, launch, growth
- free tier
- setup time
- local development experience
- fit with choices already made (e.g. on Convex: Convex file storage and its Resend/R2 components)
- lock-in and the cost of leaving later

**Live price lookups** happen only where cost differs meaningfully:

- data, email, storage: always when discussed
- hosting: when hosting is actually being compared (section 6)
- log destination: when one is being chosen

Everything else is compared on the criteria stored in `catalog.md`. Prices found are written into `docs/stack.md`
with the date they were checked.

**Off-list options are allowed.** If something outside the usual stack is clearly better for the project, it can be
recommended, marked "outside your usual stack", and recorded under `off-list`.

### Skills to install

After the stack is agreed, the advisor shows **one list** and installs only what is approved:

| Skill | Source | Why | Project or global |
|---|---|---|---|

- Our `stack-*` layer skills for the chosen areas.
- Vendor skills that match choices (section 11).
- **For any project with a UI**, it asks about the three design skills already installed globally:
  `Leonxlnx/taste-skill`, `pbakaus/impeccable`, `emilkowalski/skills`. Since they are global, the question is
  whether to also add them to the project (useful only for other people or cloud agents; locally a project copy
  duplicates them). It says which fit: taste-skill for marketing and landing pages, impeccable for product UI,
  Emil's skills for interaction and motion polish.

### Output and handoff

1. Write `docs/stack.md` (section 7) and show a short summary.
2. One yes/no: "Scaffold this?"
3. On yes, continue straight into `stack-scaffold` in the same session.
4. Later runs can resume from the file ("scaffold from docs/stack.md") without redoing the interview.
5. Existing projects: each change confirmed separately; nothing existing is migrated unless asked.

---

## 6. Catalog

### Fixed defaults (change only with a reason)

| Area | Default |
|---|---|
| Package manager | pnpm, always |
| Monorepo | Turborepo, layout in section 8 |
| Web framework | TanStack Start (Next.js when there is a specific reason) |
| Validation | Zod |
| Env | Varlock |
| Lint and format | Oxlint + Oxfmt, set up through Ultracite |
| Hosting | Vercel (alternatives below) |
| Logging | evlog wherever we own server code |

### Leans that depend on project type

| Area | Proof of concept | Real product |
|---|---|---|
| Data | Lean: SQLite, or Docker Postgres + Drizzle | **No default.** Discussed every time |

### Always discussed

**Hosting.** Vercel unless there is a reason to compare: heavy file serving or downloads, many requests or long-running
work, a tight budget, other parts already on Cloudflare (R2, D1), or the user asks. When compared, backend and frontend
are priced separately (they can be hosted in different places), with live prices. Options: Vercel, Cloudflare,
Netlify. Notes: on Vercel, Neon and Supabase can be added through the Marketplace; on Cloudflare, TanStack Start needs
its Cloudflare target and R2/D1/Workers pricing comes into play.

**Data.** Options: Convex, Postgres (Docker locally; Neon or Supabase in production), SQLite, others when better.
Questions: relational vs reactive data, realtime or collaboration, how much server logic, lock-in tolerance, local
development, branching for previews, cost at three sizes. Supabase's database, auth and storage are **three separate
decisions**: choosing its database never implies the others.

**Auth.** Better Auth, Clerk, Supabase Auth.
- Better Auth: runs in your app, no per-user cost, more to look after. Works with Convex through its adapter.
- Clerk: hosted sign-in UI, organizations, user management; per-user cost at scale. Works well with Convex and Expo.
- Supabase Auth: mainly worth it for Postgres row-level security keyed to the signed-in user. If all data access goes
  through Drizzle on the server, that advantage mostly disappears.

**Backend and API layer.** Built-in backend first; the default answer to "do we need more?" is no.
1. Is the built-in backend enough? Convex functions, TanStack Start server functions and server routes, Next.js route
   handlers.
2. Is a typed RPC layer needed (oRPC or tRPC)? It does not need a separate server: both can run inside Start or Next.js
   routes. Reasons: an Expo app needs a typed client for a non-Convex backend; a public API with an OpenAPI spec (points
   to oRPC); several frontends share one API.
3. Is a separate Hono server needed (`apps/server`)? Reasons: deployed or scaled separately; long-running work or
   websockets the framework runtime doesn't suit; webhooks or a public API kept apart from the web app.

The advisor names which reasons apply. If none do, it says so and stays with the built-in backend.

**Email.** No default. Resend (+ React Email) is easiest to set up; SES is cheapest at volume. Others when they fit.
React Email is independent of the provider, so templates survive a provider change. On Convex, its Resend component is
an option. Live prices.

**Storage.** No default. R2 (no download fees), UploadThing (fastest ready-made upload flow), Supabase Storage, Convex
file storage when on Convex. Others when they fit. Live prices.

**Web UI.**

| Approach | Fits when |
|---|---|
| Registry (`@devrahimi-cn`, shadcn + Tailwind) | Many standard controls: forms, tables, dialogs, menus. Fastest; accessibility done. |
| Tailwind only | Custom design, utility classes wanted, few complex widgets |
| Bespoke JSX + CSS | Highly visual or editorial sites, distinctive design |

Weighed on: kind of UI, how distinctive it must be, accessibility work (without the registry, dialogs, menus,
comboboxes and focus handling are built and tested by hand), setup speed. Mixing is allowed when it fits: bespoke
visuals with a few registry components for the hard interactive pieces. For bespoke, the CSS approach (CSS Modules or
plain CSS) is its own question.

**Native UI.** No default. HeroUI Native, Unistyles, Uniwind, or other. A shared look across web and native can also
come from shared design tokens rather than one UI library.

**Lint and format.** Exactly **one** set per project, never mixed:

| Set | Lint | Format |
|---|---|---|
| Oxlint + Oxfmt (default) | oxlint | oxfmt |
| Biome | biome | biome |
| ESLint + Prettier | eslint | prettier |

Rules that only exist as ESLint plugins (Convex's, `eslint-config-expo`) are loaded through Oxlint's JS plugin
support (alpha at time of writing; Ultracite's `--js-plugins`) or skipped, never by adding ESLint alongside.

**Validation alternatives.** Zod by default (AI SDK, TanStack Form, Better Auth use it natively). ArkType for speed or
developer experience; Effect Schema if Effect is used. One per project. Convex's own validators at the Convex function
boundary when on Convex.

**Effect.** Not used by default. Suggested when the backend has a lot of business logic, error handling or
concurrency.

**AI.** AI SDK. Provider access (gateway vs direct provider) discussed when AI features are in scope.

**Log destination.** Axiom, Sentry, PostHog, Better Stack, OTLP, or none (host's logs, fine for a proof of concept).
Live prices when chosen, since these bill by volume.

---

## 7. docs/stack.md

Every skill reads this file. Two parts: a YAML block skills read, then sections for people.

```markdown
---
schema: 1
project:
  name: example-app
  tier: product                 # poc | product
  platforms: [web]              # web | native | both
  created: 2026-12-02
layout:
  scope: "@example-app"
  apps:     { web: apps/web }
  packages: { db: packages/db, auth: packages/auth, ui: packages/ui, config: packages/config }

decisions:
  package-manager: pnpm
  monorepo:        turborepo
  hosting:         { web: vercel }
  web:             tanstack-start
  backend:         framework-routes      # convex | framework-routes | hono
  api:             none                  # none | orpc | trpc
  database:        { engine: postgres, local: docker, production: neon }
  orm:             drizzle
  auth:            better-auth
  validation:      zod
  env:             varlock
  tooling:         { set: oxlint-oxfmt, via: ultracite, git-hooks: lefthook }
  logging:         { lib: evlog, drain: none }
  data-fetching:   tanstack-query
  forms:           tanstack-form
  web-ui:          { approach: registry, registry: "@devrahimi-cn" }   # registry | tailwind | bespoke
  email:           { provider: resend, templates: react-email }
  storage:         { provider: r2 }
  ai:              not-needed
  effect:          not-needed
  native:          not-needed

deferred: [payments]           # needed later, not decided yet
detected: []                   # existing projects: found in code, not chosen by the advisor
off-list: []                   # choices outside the usual stack
---

# Stack

## Database: Postgres via Neon, Docker locally
**Why:** …
**Considered:** …
**Cost (checked 2026-12-02):** …
**Revisit if:** …

## Changes
- 2026-12-02: created by stack-advisor.
```

Rules:

1. Every skill reads the YAML block first. Missing or `deferred` key → ask, never guess.
2. Decisions change only with the user's approval. The skill making the change updates the YAML, writes the section,
   and adds a dated line under Changes.
3. File and code must agree. Code that contradicts the file is pointed out and the user asked which is right.
4. `not-needed` is a deliberate answer: skills don't suggest it again. A missing key means it hasn't come up.
5. `detected` separates "already here" from "chosen".
6. Cost notes stay, with the date checked; the advisor looks prices up again before suggesting a change.
7. Installed skills are **not** recorded here; `skills-lock.json` is the only record.
8. Allowed keys and values live in `stack-advisor/references/vocabulary.md`. `schema` bumps when it changes.

---

## 8. Monorepo layout (`stack-scaffold/references/layout.md`)

```
apps/
  web/        TanStack Start (or Next.js)
  server/     Hono, only when a separate server is chosen
  native/     Expo, only when mobile is in scope
packages/
  backend/    Convex (convex/ folder), when Convex is the backend
  api/        oRPC/tRPC routers and context, only when an RPC layer is chosen
  auth/       auth configuration, when auth runs in our code
  db/         Drizzle schema, migrations, drizzle.config.ts, docker-compose.yml (local Postgres)
  ui/         shared UI, only when the registry is chosen or several apps share components
  config/     tsconfig.base.json and other shared config
```

- Package names `@<project>/<package>`; `exports` point at source (no build step for internal packages).
- `pnpm-workspace.yaml` lists `apps/*` and `packages/*` and holds a **catalog** for shared versions
  (`"zod": "catalog:"`). No versions are pinned in the skill: the latest is resolved at scaffold time.
- Root `package.json`: `packageManager`, turbo scripts (`dev`, `build`, `check-types`, `lint`, `check`), filtered
  scripts per app, `env` codegen.
- No `.npmrc`: pnpm 11+ reads `nodeLinker` (and other workspace settings) only from `pnpm-workspace.yaml`, which
  sets `nodeLinker: isolated` and `allowBuilds`. Expo supports isolated installs from SDK 54; fallback is
  `nodeLinker: hoisted`.
- One `.env.schema` per app/package that reads env (Varlock), with generated types.
- Registry projects: `components.json` in the web app and in `packages/ui` (shadcn's monorepo setup), with the
  registry added as `@devrahimi-cn` so components install into `packages/ui`.
- Only `README.md`, `AGENTS.md`, `CLAUDE.md` and config files at the root; documents in `docs/`.

---

## 9. stack-scaffold

Order:

1. Read `docs/stack.md`.
2. Root files from `assets/`: `pnpm-workspace.yaml`, root `package.json`, `turbo.json`, `tsconfig.json`,
   `.gitignore`, `packages/config`.
3. Apps with official CLIs, then moved into `apps/` and connected to the workspace:
   `pnpm dlx @tanstack/cli@latest create`, `pnpm create next-app@latest`, `pnpm create expo-app@latest`; Convex
   initialised in `packages/backend`. Exact flags checked against each CLI's `--help` at run time.
4. Packages per decisions (`db`, `auth`, `api`, `ui`), each through its layer skill.
5. Tooling: `pnpm dlx ultracite init` (section 10).
6. Logging: `evlog init` where applicable.
7. Remaining layer skills in dependency order: env → db → auth → api → data → ui → email/storage/ai → deploy.
8. `AGENTS.md` and `CLAUDE.md` (section 10), after Ultracite and evlog have written theirs. Our sections go at the
   top (project overview read first); the Ultracite and evlog blocks are never edited.
9. `docs/data-and-server.md` from `stack-data`, with the project's real paths.
10. Verification gate: `pnpm install`, `pnpm check-types`, lint/format check, `pnpm build`, every app's `dev` starts.
    Failures are fixed before reporting done.
11. `git init` and a first commit only if the user wants it.

---

## 10. Layer skill notes

**stack-tooling**
```bash
pnpm dlx ultracite init --linter oxlint --pm pnpm --integrations lefthook --type-aware --yes
```
- `--linter` follows `decisions.tooling.set` (`oxlint` | `biome` | `eslint`).
- `--type-aware` adds Oxlint's type-aware rules (floating promises etc.).
- Agent hooks (`--hooks claude codex`, auto-fix after each edit) left off for now; can be tried later.
- Ultracite writes rules into `AGENTS.md`; the scaffold adds its own sections afterwards.
- Noisy rules are turned off in the project config, with the reason recorded in `docs/stack.md`. Ultracite stays.

**stack-api**: the three questions from section 6, plus wiring for the chosen pieces: oRPC/tRPC inside Start or
Next.js routes, or served from `apps/server` (Hono); typed clients for web and native.

**stack-data**: reference `references/tanstack-query.md`, general rules only, written from TanStack's docs and standard
practice. Sections per data access path:
- *TanStack Start server functions*
  - Flow: server function → `queryOptions` → route loader fills the cache → page reads with a suspense hook → mutation
    writes the server's answer back into the cache.
  - One `QueryClient` in the router context, set up for server rendering.
  - Server functions: `GET` reads, `POST` changes; auth middleware and the session's user id (never an id from the
    browser) for scoping; a validator with bounds on every input; not-found for anything missing or not the caller's;
    changes return the updated record; pass the abort signal through; data access in a server-only module, the
    function file stays thin.
  - Errors: unexpected server errors never reach the browser; one error type for messages meant for people.
  - Queries: key factories (broadest first), only `queryOptions`/`infiniteQueryOptions` (no inline keys), a default
    `staleTime` with any exception explained in a comment, retries never for 4xx/not-found/signed-out, no refetch on
    focus for records copied into editable state.
  - Loaders: which call to use (`queryClient.query()` variants, replacing the deprecated `ensureQueryData` /
    `fetchQuery` / `prefetchQuery` from Query 5.102; parallel with
    `Promise.all`); return only what `head` needs; `loaderDeps` for search params that change data.
  - Components: suspense hooks for a page's main data; `useQuery` with every state handled for side sections; a query
    boundary so one failed section doesn't take down the page; never copy query data into `useState` (except as the
    initial value of something being edited).
  - Mutations: one hook file per kind of record; write the answer into the cache on success; failure shown as a toast
    or inline, never both; declare what a mutation makes stale; optimistic updates only for small, likely edits; work
    that must survive unmount goes in `mutationFn`; `scope` for changes that must run in order.
  - Loading UI: skeletons for content of known shape, spinners for running actions.
  - Checklists (new kind of record, new page) and a "never" list.
- *oRPC/tRPC*: their TanStack Query integrations generate the query options; mutation and component rules still apply.
- *Convex*: its reactive queries replace manual cache writes; Convex's query integration with TanStack Query; its own
  rules.
- Writes `docs/data-and-server.md` into the project from this reference, with real paths. From then on it grows with
  that project, and `AGENTS.md` points to it.

**stack-logging**
- evlog wherever we own server code: TanStack Start (through Nitro), Next.js, Hono, oRPC, Cloudflare Workers, AI SDK.
  Not documented for Convex or Expo, so not used there unless that changes.
- **One error type per project**: an `AppError` (a sentence for the person, a `code`, a `status`, plus evlog's
  `why`/`fix`), recognised by `code`, not `instanceof`. evlog's request logging replaces any custom error-logging
  middleware, so every server error is logged with full context. Written per project, not from a registry.
- Destination per project (section 6). `evlog init` writes its own `AGENTS.md` rules.
- Check the current stable major at install time (2.x was `latest` on 2026-12-02; 3.0 in beta, needs Node 22+).

**stack-env**: Varlock `.env.schema` per app/package, generated types, `env:generate` script; secrets marked
sensitive; how values reach the host (handled with `stack-deploy`).

**stack-db**: per engine: local setup (Docker Compose, SQLite file, Convex dev), production provider, Drizzle config
and migration scripts, seeding, preview branches where the provider has them.

**stack-auth**: per provider: where config lives (`packages/auth` or Convex), session access on server and client,
protecting routes and server functions, Expo integration when native is in scope.

**stack-ui-web**: per approach: registry setup in `packages/ui` and `components.json`; Tailwind-only setup; bespoke
CSS setup. Installs from the registry only when that approach is chosen.

**stack-ui-native** / **stack-mobile**: Expo in `apps/native` with pnpm; chosen native UI library; sharing types,
validation and API clients with web.

**stack-email** / **stack-storage**: per provider, set up directly from the provider's docs (no shared adapters):
client setup, env vars in `.env.schema`, sending or uploading from server code, local development behaviour.

**stack-ai**: AI SDK setup, provider access, streaming routes in the chosen framework, evlog's AI SDK integration when
logging is on.

**stack-deploy**: link the project to the host, push env from Varlock to the host, preview deployments, per-host build
settings (e.g. TanStack Start's Cloudflare target).

### AGENTS.md template (written by the scaffold)

Short (under ~40 lines); detail lives in `docs/`.

- **Stack**: decisions in `docs/stack.md`; layout and package names.
- **Read before changing**: `docs/data-and-server.md` (and later docs), each with the paths that mean it applies.
  Keep each doc true: a change to a pattern updates the doc in the same commit.
- **Where things go**: only README, `AGENTS.md`, `CLAUDE.md` and config at the root; documents in `docs/`.
- **Before committing**: `pnpm check` (types, lint, format, tests) and `pnpm build`.
- Sections written by Ultracite and evlog, kept as they write them.

`CLAUDE.md` contains only `@AGENTS.md`.

---

## 11. Vendor skills

Proposed per choice and always approved first. Sources confirmed so far:

| Choice | Skill |
|---|---|
| Supabase (any part) | `supabase/agent-skills` |
| evlog | `pnpm dlx skills add https://www.evlog.dev` |
| Ultracite | `ultracite init --install-skill` |
| UI projects (already global) | `Leonxlnx/taste-skill`, `pbakaus/impeccable`, `emilkowalski/skills` |

The full, confirmed mapping (checked 2026-12-02) is in `skills/stack/stack-advisor/references/skills.md`, including
vendors with no official skill yet, so the advisor can re-check them.

---

## 12. Test fixtures

Made-up project descriptions in `tests/fixtures/`, re-run after editing the catalog or criteria to check
recommendations haven't drifted:

1. Quick web proof of concept
2. Web SaaS product
3. Web + mobile product
4. Existing-repo investigation (a small generated repo with deliberate conflicts: two validation libraries, env read
   from `process.env`, two lint toolsets)

Each fixture has the expected key decisions and the areas that must be discussed rather than defaulted.

---

## 13. Build order

1. **Repo skeleton**: layout, README, LICENSE, CI. **`stack-advisor`** with all its references (catalog, evaluate,
   vocabulary, interview, investigate, stack-md). Test on fixtures 1–4.
2. **`stack-scaffold`** + `stack-tooling` + `stack-env` + `stack-db`. First real end-to-end run → tag `v0.1.0`.
3. **Remaining `stack-*` skills**: auth, api, data, validation, logging, ui-web, ui-native, mobile, email, storage, ai,
   effect, deploy. → tag `v1.0.0`.
4. **Packs** on skills.sh bundling our skills with chosen vendor skills.

Temporary files made while building (sample projects, generated test repos) are deleted as soon as they've been used.

---

## 14. Verified while building, and still open

Checked against official docs on 2026-12-02 and written into the skills:

- TanStack Start + evlog: `evlog/nitro/v3` module, error handler on the root route; Start server functions answer
  with errors in the body, so the skill logs and masks them in function middleware.
- Defining `src/start.ts` turns off Start's automatic CSRF protection for server functions; skills add it back.
- shadcn: the registry must be registered as `@devrahimi-cn` (its items depend on `@devrahimi-cn/<item>`); items are
  installed from `packages/ui`.
- Oxlint JS plugins are still alpha; Convex documents an Oxlint setup; Biome can't load Convex's rules.
- Ultracite writes `AGENTS.md` only with `--agents`; evlog writes only inside its own markers.
- Official CLIs: `@tanstack/cli create` (the old `create @tanstack/start` is deprecated), create-next-app,
  create-expo-app, create-hono, Convex agent mode.
- Vendor skill sources (section 11, now in `stack-advisor/references/skills.md`).

Still open (needs a real end-to-end scaffold):

- `lefthook install` fails outside a git repository, so the scaffold offers `git init` first. Confirm on a real run.
- Varlock end to end: imported schemas, Next.js build key, Expo inlining, `varlock-wrangler` on Cloudflare.
- Mid-session skill installs: reading `SKILL.md` by path in Claude Code, Codex and Cursor.
- Smaller unverified details are marked "check" inside the skills' references.

---

## 15. Decisions log

| Date | Decision |
|---|---|
| 2026-12-02 | Agent skills over a CLI; no scaffolder dependency; same layout as Better-T-Stack, owned as a spec |
| 2026-12-02 | Repo `DevRahimi/devrahimi-skills`, public, MIT; `stack-` prefix; listed on skills.sh through installs |
| 2026-12-02 | pnpm for everything |
| 2026-12-02 | Fixed defaults: TanStack Start, Zod, Varlock, Turborepo, Oxlint + Oxfmt, Vercel, evlog |
| 2026-12-02 | Discussed per project: data, auth, API layer, email, storage, web UI, native UI, log destination, hosting alternatives |
| 2026-12-02 | One lint/format set per project, never mixed; Ultracite sets it up |
| 2026-12-02 | Built-in backends preferred; Hono/oRPC/tRPC only when justified |
| 2026-12-02 | Supabase database, auth and storage are independent choices |
| 2026-12-02 | Live prices only where cost differs: data, email, storage, hosting when compared, log destination |
| 2026-12-02 | Advisor: one approval, then scaffolds in the same session; existing projects confirmed change by change |
| 2026-12-02 | Skill installs always proposed and approved; design skills asked about for UI projects |
| 2026-12-02 | Registry unchanged; UI only; used only when chosen. No bespoke adapters or shared app code |
| 2026-12-02 | One error type per project (`AppError` with evlog's `why`/`fix`) |
| 2026-12-02 | `docs/stack.md` format agreed; cost notes kept with dates; `skills-lock.json` is the only skill record |
| 2026-12-02 | Skills are project-agnostic: no references to any existing project |
| 2026-12-02 | Built: registry namespace is `@devrahimi-cn` (its items depend on it); no `.npmrc` (pnpm reads workspace settings from `pnpm-workspace.yaml`); our `AGENTS.md` sections go above the Ultracite and evlog blocks |
| 2026-12-02 | Built: data rules use TanStack Query's `query()`/`infiniteQuery()` (the older loader methods are deprecated); the error type is built on evlog's error with a required `code` |
| 2026-12-02 | Built: a version range is pinned only when a vendor's docs require it (e.g. Better Auth's Convex component) |
