# devrahimi-skills

Agent skills for Claude Code, Codex, Cursor and any agent that reads [Agent Skills](https://agentskills.io).
Installable with the [skills CLI](https://skills.sh).

## Stack skills

Plan a project's stack with you, record the decisions in `docs/stack.md`, then build or extend the project to match.
Nothing is installed or changed without your approval.

### Install

The two entry points go in globally, once per machine:

```bash
pnpm dlx skills add DevRahimi/devrahimi-skills --skill stack-advisor --skill stack-scaffold \
  -g -a claude-code -a codex -a cursor
```

Then ask your agent to plan a new project or look at an existing one. `stack-advisor` proposes the layer skills that
project needs and installs the ones you approve into the project (recorded in `skills-lock.json`).

Install everything at once instead:

```bash
pnpm dlx skills add DevRahimi/devrahimi-skills --skill 'stack-*'
```

Requires Node 22+ and pnpm.

### Skills

| Skill | Does |
|---|---|
| `stack-advisor` | Interviews you (new project) or investigates the code (existing project), compares options with live prices where cost matters, and writes `docs/stack.md` |
| `stack-scaffold` | Builds a pnpm + Turborepo monorepo from `docs/stack.md` with official CLIs, runs the layer skills in order, and checks it installs, type-checks, lints, builds and starts |
| `stack-tooling` | One lint/format set per project (Oxlint + Oxfmt by default) through Ultracite, with lefthook |
| `stack-env` | Varlock env schemas and generated types per app and package |
| `stack-db` | Convex, Postgres (Docker, Neon, Supabase), SQLite; Drizzle |
| `stack-auth` | Better Auth, Clerk or Supabase Auth |
| `stack-api` | Built-in backend first; oRPC, tRPC or a Hono server only when there's a reason |
| `stack-data` | TanStack Query and Form rules; writes the project's `docs/data-and-server.md` |
| `stack-validation` | Zod, ArkType or Effect Schema (one per project) and input-validation rules |
| `stack-effect` | When and how to use Effect |
| `stack-logging` | evlog, the project's error type, and where logs go |
| `stack-ui-web` | Web UI: the devrahimi-cn shadcn registry, Tailwind only, or bespoke CSS |
| `stack-ui-native` | Native UI: HeroUI Native, Unistyles or Uniwind |
| `stack-mobile` | Expo in the monorepo |
| `stack-email` | Email provider chosen per project (Resend, SES, …) with React Email |
| `stack-storage` | File storage chosen per project (R2, UploadThing, Supabase Storage, Convex) |
| `stack-ai` | AI SDK setup and conventions |
| `stack-deploy` | Vercel (default), Cloudflare or Netlify; env sync; previews; EAS for native |

### How it works

1. **Decide.** `stack-advisor` applies a few fixed defaults (pnpm, Turborepo, TanStack Start, Zod, Varlock,
   Oxlint + Oxfmt, Vercel, evlog) and discusses everything else per project: data, auth, API layer, email, storage,
   web and native UI, log destination, and hosting when there's a reason to compare.
2. **Record.** Decisions, reasons, dated cost notes and a change log go in `docs/stack.md`. Every other skill reads it
   first.
3. **Build.** `stack-scaffold` (new projects) or the individual layer skills (existing projects) set things up
   directly from each provider's docs, then verify.

## Repo

```
skills/<category>/<skill>/   SKILL.md, references/, assets/
tests/fixtures/              made-up projects for checking stack-advisor's recommendations
scripts/validate-skills.mjs  frontmatter, naming, size and link checks (also run in CI)
PLAN.md                      the design these skills follow
CONTRIBUTING.md              conventions for writing skills here
```

## License

MIT
