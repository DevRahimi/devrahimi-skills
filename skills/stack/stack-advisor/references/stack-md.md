# docs/stack.md: format and rules

`docs/stack.md` records a project's stack decisions. Every `stack-*` skill reads it before acting. It has two parts:
a YAML block that skills read, then sections for people.

## Rules

1. **Read the YAML block first.** A key that is missing or listed in `deferred` is undecided: ask, never guess.
2. **Decisions change only with the person's approval.** The skill making a change updates the YAML, writes or updates
   the decision's section, and adds a dated line under `## Changes`.
3. **The file and the code must agree.** Code that contradicts the file (a second validation library, a different
   database) is pointed out, and the person is asked which is right. Fix whichever is wrong.
4. **`not-needed` is a deliberate answer.** Don't suggest that area again unless the person raises it.
5. **`detected`** lists keys that were found in an existing project rather than chosen. Treat them as facts about the
   code, not preferences; suggest changes only when asked or when they conflict with something chosen.
6. **Cost notes stay, with the date checked.** Look prices up again before using them to argue for a change.
7. **Installed skills are not recorded here.** `skills-lock.json` is the only record.
8. **Spellings come from `vocabulary.md`.** Anything else must be listed under `off-list`.
9. **Keep sections short.** Why, what else was considered, cost (when looked up), when to revisit. Three to eight
   lines each.

## Template

```markdown
---
schema: 1
project:
  name: example-app
  tier: product
  platforms: [web]
  created: YYYY-MM-DD
layout:
  scope: "@example-app"
  apps:     { web: apps/web }
  packages: { db: packages/db, auth: packages/auth, ui: packages/ui, config: packages/config }

decisions:
  package-manager: pnpm
  monorepo:        turborepo
  hosting:         { web: vercel }
  web:             tanstack-start
  backend:         [framework-routes]
  api:             none
  database:        { engine: postgres, local: docker, production: neon }
  orm:             drizzle
  auth:            better-auth
  validation:      zod
  env:             varlock
  tooling:         { set: oxlint-oxfmt, via: ultracite, git-hooks: lefthook }
  logging:         { lib: evlog, drain: none }
  data-fetching:   tanstack-query
  forms:           tanstack-form
  web-ui:          { approach: registry, registry: "@devrahimi-cn" }
  email:           { provider: resend, templates: react-email }
  storage:         { provider: r2 }
  ai:              not-needed
  effect:          not-needed
  native:          not-needed

deferred: []
detected: []
off-list: []
---

# Stack

One or two sentences: what the project is and who it is for.

## Database: Postgres (Neon in production, Docker locally)
**Why:** …
**Considered:** …
**Cost (checked YYYY-MM-DD):** …
**Revisit if:** …

## <next decision>
…

## Changes
- YYYY-MM-DD: created by stack-advisor.
```

Sections are written for decisions that were discussed. Fixed defaults (pnpm, Turborepo, Varlock, Zod, the lint set)
get one combined section, "Defaults", listing them, unless one was changed.

## Existing projects

- Fill `decisions` with what the code uses, using the vocabulary, and list those keys under `detected`.
- Add a `## Findings` section before `## Changes`: what's missing and what conflicts with these conventions, each with
  a suggested fix marked optional.
- When the person later chooses to keep or change a detected item, remove it from `detected` and write its section.
