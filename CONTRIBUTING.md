# Writing skills for this repo

Every skill in this repo follows these conventions. Read this before adding or changing one.

## Layout

```
skills/<category>/<skill-name>/
├─ SKILL.md          # required
├─ references/       # optional: loaded on demand, one level deep
├─ assets/           # optional: templates and files the skill copies
└─ scripts/          # optional: small, readable helpers only
```

- `name` in the frontmatter equals the folder name, is lowercase letters, digits and single hyphens, 1–64 chars, and
  is unique across the whole repo (installs are flat per agent).
- `description` is 1–1024 chars and says **what the skill does and when to use it**. Agents choose skills by matching
  this text, so name the situations and words a person would use.
- `SKILL.md` stays under 500 lines (aim for under 200). Put detail in `references/` and link it from `SKILL.md`.
- No `curl | sh`, no downloading executables, no obfuscated scripts. skills.sh rates public skills for security.

Frontmatter:

```yaml
---
name: stack-email
description: <what it does>. Use when <situations>.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---
```

## Shape of a `stack-*` layer skill

```markdown
# <Title>

One paragraph: what this skill covers, and what it leaves to other skills.

## Before you start
1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.<key>`, `layout`, …
2. Key missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison method).
   Key is `not-needed` → confirm with the person before adding it.
3. Check the current official docs for the chosen option before writing code (Context7, or the URLs in the option's
   reference file). Versions, flags and APIs change.

## Steps
Numbered. Option-specific wiring lives in `references/<option>.md`.

## Rules
Conventions that keep applying after setup.

## Check
Commands to run and what passing looks like. Fix failures before reporting done.

## Record
How to update `docs/stack.md` (YAML, a section with the reason, a dated line under Changes).
```

## Conventions every skill follows

- **pnpm only.** `pnpm add`, `pnpm dlx` (never `npx`, `npm`, `yarn` or `bun` commands).
- **No pinned versions in skills.** Install the latest stable at run time. Dependencies used by more than one workspace
  package go in the pnpm catalog (`pnpm-workspace.yaml`) and are referenced as `"catalog:"`. The one exception: when
  a vendor's docs require a specific version or range (a peer range pinned by a component, an exact native-module
  version), follow the docs and say why in one line.
- **Paths come from `layout` in `docs/stack.md`.** The defaults are in `stack-scaffold/references/layout.md`.
- **Env through Varlock.** Every variable is declared in the `.env.schema` of the app or package that reads it, and read
  through the generated env module, never `process.env` directly.
- **Logging through evlog** where `decisions.logging` uses it. **Errors** follow the one-error-type rule in
  `stack-logging`.
- **One of each.** One validation library, one lint/format set, one data-fetching approach per project.
- **Set up providers directly.** Follow the provider's own docs. No shared adapter or wrapper layers across providers.
- **Ask before changing.** No silent installs (skills or packages outside the chosen stack), no migrations of existing
  choices unless asked, every change to `docs/stack.md` approved.
- **Project-agnostic.** Never mention, link or rely on any real project. Examples use `example-app` and generic names
  such as `<kind>` for a kind of record.
- **Facts that change** (prices, versions, CLI flags, API names): say where to check them at run time; when a reference
  records one, give the date it was checked.

## Writing style

- Plain and direct, addressed to the agent ("Read…", "Run…", "Ask…").
- Say why when a rule isn't obvious, in one sentence.
- Tables for comparisons, numbered lists for steps, short bullets for rules.
- Code blocks only for commands and small config; no large boilerplate the official CLI generates anyway.

## Validate

```bash
node scripts/validate-skills.mjs
```

CI runs the same script on every push and pull request.
