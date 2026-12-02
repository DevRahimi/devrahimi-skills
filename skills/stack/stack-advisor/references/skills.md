# Skills to propose

Which skills to propose for a project, based on the decisions in `docs/stack.md`. List checked 2026-12-02.

- Always propose, never install silently. Show one table and let the person approve, drop or add rows:

  | Skill | Source | Why | Scope |
  |---|---|---|---|
  | `stack-db` | `DevRahimi/devrahimi-skills` | `database: postgres + drizzle` | project |
  | `neon-postgres` | `neondatabase/agent-skills` | `database.production: neon` | project |

- Install only the approved rows, one command per source, project scope (the default):

  ```bash
  pnpm dlx skills add <source> --skill <a> --skill <b> -a claude-code -a codex -a cursor -y
  ```

- `skills-lock.json` is the only record of installed skills. Commit it; don't list skills in `docs/stack.md`.
- Vendor skills move, get renamed or get removed. Before proposing one, check it still exists
  (`pnpm dlx skills add <source> --list`, or `https://skills.sh/<source>`). Drop rows that no longer resolve and say so.
- Propose the few skills that match the decisions, not a vendor's whole repo.

## Our skills

Source: `DevRahimi/devrahimi-skills`. One skill per decided area. Skip areas that are `not-needed`; for `deferred`
areas, propose the skill only once the area is decided.

| Decision keys | Skill |
|---|---|
| `tooling` | `stack-tooling` |
| `env` | `stack-env` |
| `database`, `orm` | `stack-db` |
| `auth` | `stack-auth` |
| `backend`, `api` | `stack-api` |
| `data-fetching`, `forms` | `stack-data` |
| `validation` | `stack-validation` (always: it holds the validation rules, whichever library) |
| `effect` | `stack-effect` |
| `logging` | `stack-logging` |
| `web`, `web-ui` | `stack-ui-web` |
| `native` | `stack-mobile` |
| `native-ui` | `stack-ui-native` |
| `email` | `stack-email` |
| `storage` | `stack-storage` |
| `ai` | `stack-ai` |
| `hosting` | `stack-deploy` |

`stack-advisor` and `stack-scaffold` are installed globally. Don't propose them per project.

## Vendor skills

Official skills, published by the vendor or the library's maintainer, installable with the skills CLI. Install with
`pnpm dlx skills add <source> --skill …` plus the agent flags above. Skills in brackets are for when that part of
the vendor's product is actually used.

| Decision value | Source | Skills | Source URL |
|---|---|---|---|
| `database.engine: convex` (also `convex-storage`, `data-fetching: convex*`) | `convex/agent-skills` | `convex` (entry point; points to the others such as `convex-migrate`, `convex-test` when needed) | https://github.com/convex/agent-skills |
| `database.production: neon` | `neondatabase/agent-skills` | `neon-postgres` | https://github.com/neondatabase/agent-skills |
| `database.production: supabase`, `auth: supabase-auth`, `storage: supabase-storage` | `supabase/agent-skills` | `supabase`, `supabase-postgres-best-practices` | https://github.com/supabase/agent-skills |
| `auth: better-auth` | `better-auth/skills` | `better-auth-best-practices`, `better-auth-security-best-practices` (`create-auth`, `email-and-password-best-practices`, `organization-best-practices`, `two-factor-authentication-best-practices`) | https://github.com/better-auth/skills |
| `auth: clerk` | `clerk/skills` | `clerk`, `clerk-setup`, plus `clerk-tanstack-patterns` (`tanstack-start`), `clerk-nextjs-patterns` (`nextjs`), `clerk-expo` (`expo`) (`clerk-orgs`, `clerk-webhooks`, `clerk-custom-ui`, `clerk-billing`) | https://github.com/clerk/skills |
| `api: orpc` | `middleapi/orpc` | `orpc` (`orpc-contract`, `orpc-openapi` for a public API) | https://github.com/middleapi/orpc |
| `backend` has `hono` | `honojs/skills` | `hono` | https://github.com/honojs/skills |
| `effect` (any scope), `validation: effect-schema` | `Effect-TS/skills` | `effect-ts` | https://github.com/Effect-TS/skills |
| `validation: arktype` | `arktypeio/arktype` | `arktype` | https://github.com/arktypeio/arktype |
| `env: varlock` | `dmno-dev/varlock` | `varlock` | https://github.com/dmno-dev/varlock |
| `tooling.via: ultracite` | `haydenbleasel/ultracite` | `ultracite` (or `ultracite init --install-skill` during setup; use one route, not both) | https://github.com/haydenbleasel/ultracite |
| `tooling.set: oxlint-oxfmt`, existing project moving off ESLint/Prettier | `oxc-project/oxc` | `migrate-oxlint`, `migrate-oxfmt` | https://github.com/oxc-project/oxc |
| `monorepo: turborepo` | `vercel/turborepo` | `turborepo` | https://github.com/vercel/turborepo |
| `logging.lib: evlog` | `https://www.evlog.dev` | `review-logging-patterns`, `analyze-logs` (`build-audit-logs`) | https://www.evlog.dev/.well-known/skills/index.json |
| `logging.drain: axiom` | `axiomhq/skills` | all (`--skill '*'`; they depend on each other, per the README) | https://github.com/axiomhq/skills |
| `ai.sdk: ai-sdk` | `vercel/ai` | `ai-sdk` | https://github.com/vercel/ai |
| `web: tanstack-start` | `TanStack/router` | `react-start`, `start-core`, `router-core` | https://github.com/TanStack/router |
| `web: nextjs` | `vercel/next.js` | `next-dev-loop`, `next-performance` | https://github.com/vercel/next.js/tree/canary/skills |
| `web` (either, React) | `vercel-labs/agent-skills` | `vercel-react-best-practices`, `vercel-composition-patterns` | https://github.com/vercel-labs/agent-skills |
| `web-ui.approach: registry` | `shadcn-ui/ui` | `shadcn` | https://github.com/shadcn-ui/ui |
| `hosting.web: vercel` | `vercel-labs/agent-skills` | `deploy-to-vercel`, `vercel-cli-with-tokens` | https://github.com/vercel-labs/agent-skills |
| `hosting: cloudflare`, `database.production: d1`, `storage: r2` | `cloudflare/skills` | `cloudflare`, `wrangler`, `workers-best-practices` | https://github.com/cloudflare/skills |
| `hosting: netlify` | `netlify/context-and-tools` | `netlify-deploy`, `netlify-config`, `netlify-frameworks` | https://github.com/netlify/context-and-tools |
| `native: expo` | `expo/skills` | `expo-overview`, `expo-router`, `expo-ui` (`expo-upgrade` when upgrading) | https://github.com/expo/skills |
| `native: expo` | `vercel-labs/agent-skills` | `vercel-react-native-skills` | https://github.com/vercel-labs/agent-skills |
| `hosting.native: eas` | `expo/skills` | `eas-workflows`, `eas-update`, `eas-app-stores` | https://github.com/expo/skills |
| `native-ui: heroui-native` | `heroui-inc/heroui` | `heroui-native` (`heroui-react` if the web app also uses HeroUI, off-list) | https://heroui.com/docs/native/getting-started/agent-skills |
| `native-ui: uniwind` | `uni-stack/uniwind` | `uniwind` | https://github.com/uni-stack/uniwind |
| `native-ui: unistyles` | `jpudysz/react-native-unistyles` | `react-native-unistyles-v3` | https://github.com/jpudysz/react-native-unistyles |
| `email.provider: resend`, `email.templates: react-email` | `resend/resend-skills` | `resend`, `email-best-practices`, `react-email` (templates) | https://github.com/resend/resend-skills |

Notes:

- TanStack Router and Start ship their skills inside the npm packages. The skills CLI installs them from GitHub (main
  branch). TanStack's own route is `npx @tanstack/intent@latest install`, which follows the installed package
  versions but is not recorded in `skills-lock.json`. Offer the skills CLI by default; mention Intent if versions
  drift.
- `react-email` in `resend/resend-skills` is the same skill as in `resend/react-email`; install it from one source.
- A Convex project using Resend can use the Convex Resend component; the `resend` skill still applies.

### Official, but not through the skills CLI

Mention these when the decision matches; the person installs them their own way, and they won't appear in
`skills-lock.json`.

| Decision value | What exists | Source URL |
|---|---|---|
| HeroUI Pro (web or native, off-list) | `heroui-react-pro`, `heroui-native-pro`, `heroui-pro-design-taste`; curl installer that needs the person's Pro token | https://heroui.pro/docs/react/getting-started/agent-skills |
| `logging.drain: sentry` | Agent plugins per tool (`getsentry/plugin-claude`, `plugin-codex`, `plugin-cursor`); the skills.sh copies come from a `skills-legacy` folder, so don't use those | https://github.com/getsentry/sentry-for-ai |
| `logging.drain: posthog` | Claude Code plugin marketplace (`/plugin marketplace add PostHog/skills`) | https://github.com/PostHog/skills |
| `logging.drain: better-stack` | Claude Code plugin with its MCP server (`BetterStackHQ/claude-plugin`); the skills need that MCP server | https://github.com/BetterStackHQ/claude-plugin |

## Design skills

Only for projects with a UI. These are installed globally already; ask whether to also add them to the project
(useful only for other people or cloud agents working on the repo). Say which fit.

| Source | Skills | Fits | Source URL |
|---|---|---|---|
| `Leonxlnx/taste-skill` | `design-taste-frontend` | Marketing and landing pages | https://github.com/Leonxlnx/taste-skill |
| `pbakaus/impeccable` | `impeccable` | Product UI: dashboards, app screens | https://github.com/pbakaus/impeccable |
| `emilkowalski/skills` | `emil-design-eng`, `animate` (`animate-expo` for native) | Interaction and motion polish | https://github.com/emilkowalski/skills |

## Not found (checked 2026-12-02)

No official skill installable with the skills CLI. Re-check before saying so again (skills.sh search, the vendor's
docs, the vendor's GitHub org); third-party skills for these exist but are not proposed by default.

- Drizzle (nothing from `drizzle-team`)
- UploadThing (nothing from `pingdotgg`)
- Zod (`colinhacks/zod` only has a contributor `triage` skill)
- Tailwind CSS (nothing from `tailwindlabs`)
- Biome (`biomejs/biome` only has contributor skills for developing Biome itself)
- tRPC (`trpc/trpc` removed its user-facing skills on 2026-10-31; skills.sh still lists stale entries)
- TanStack Query and TanStack Form (no skills in their repos; only Router and Start ship them)
- Better Stack, PostHog, Sentry, HeroUI Pro: official, but plugin or installer only (see above)
