---
name: stack-advisor
description: Plans the tech stack for a new project by interviewing the person, or investigates an existing project's stack, then compares options (with live prices where cost matters), recommends, and records the agreed decisions in docs/stack.md before handing off to stack-scaffold or the stack-* layer skills. Use when starting a new app or project, choosing a tech stack, deciding between tools (database, auth, email, storage, hosting, UI, API layer), auditing what an existing repo uses, or adding a new capability to an existing project.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Stack advisor

Decides a project's stack with the person and writes it down in `docs/stack.md`, which every other `stack-*` skill
reads. It does not create or change project code itself: it hands off to `stack-scaffold` (new projects) or to the
layer skills (existing projects).

References (read when the step needs them):

| File | Use |
|---|---|
| [catalog.md](references/catalog.md) | Fixed defaults, leans, and options per open area |
| [evaluate.md](references/evaluate.md) | How to compare options and when to look up prices |
| [interview.md](references/interview.md) | Questions for new projects |
| [investigate.md](references/investigate.md) | What to inspect in an existing project |
| [vocabulary.md](references/vocabulary.md) | Allowed keys and values for `docs/stack.md` |
| [stack-md.md](references/stack-md.md) | `docs/stack.md` format, template and rules |
| [skills.md](references/skills.md) | Which skills to propose for which decisions |

## 1. Pick the mode

- **No code yet** (empty folder, or the person describes an idea) → **interview**.
- **Existing code** → **investigate**. If `docs/stack.md` exists, start from it and check it against the code.
- **Existing project, specific request** ("add email", "which database should we move to?") → investigate briefly
  (enough to fill the YAML), then decide only the requested area.

## 2a. Interview (new project)

1. Follow [interview.md](references/interview.md). First question after "what is it": proof of concept or real
   product?
2. Apply the fixed defaults from [catalog.md](references/catalog.md) without discussing them. Mention them once in
   the summary.
3. For every open area the project needs, follow [evaluate.md](references/evaluate.md): short comparison table,
   recommendation with reasons, then ask. Look up live prices only for data, email, storage, hosting (when compared)
   and log destination.
4. Options outside the usual stack are allowed when clearly better. Mark them "outside your usual stack".

## 2b. Investigate (existing project)

1. Follow [investigate.md](references/investigate.md): inventory, detection, findings.
2. Record found choices under `detected`. Treat them as facts about the code.
3. Suggestions to change existing choices are optional and only shown as findings. Never migrate anything unless the
   person asks.

## 3. Agree and record

1. Show the agreed stack as one table (area, choice, one-line reason) and the open items (`deferred`).
2. Write `docs/stack.md` from the template in [stack-md.md](references/stack-md.md), with the spellings in
   [vocabulary.md](references/vocabulary.md). Include dated cost notes for anything priced.
3. Fill `layout` from `stack-scaffold`'s layout defaults, keeping only the apps and packages this stack needs:
   - `apps.web` when `platforms` has `web`; `apps.native` when it has `native`; `apps.server` only when `backend`
     has `hono`
   - `packages.backend` for Convex; `packages.db` for Drizzle; `packages.auth` when auth runs in our code
     (`better-auth`); `packages.api` only with `orpc`/`trpc`; `packages.ui` when `web-ui.approach` is `registry` or
     several apps share UI; `packages.config` always.

## 4. Skills to install

Never install anything silently. Build one list from [skills.md](references/skills.md) and show it:

| Skill | Source | Why | Scope |
|---|---|---|---|
| `stack-db` | `DevRahimi/devrahimi-skills` | `database: postgres + drizzle` | project |

- Our `stack-*` layer skills for every area that was decided (not for `not-needed` areas).
- Vendor skills matching the decisions.
- For any project with a UI, ask about the design skills in [catalog.md](references/catalog.md#design-skills),
  saying which fit and that they're already global.

Install only the approved ones, all in one command per source, into the project:

```bash
pnpm dlx skills add DevRahimi/devrahimi-skills --skill stack-db --skill stack-auth -a claude-code -a codex -a cursor -y
```

Commit `skills-lock.json` along with the rest. It is the only record of installed skills; don't list them in
`docs/stack.md`.

## 5. Hand off

- **New project**: ask one question: "Scaffold this now?" On yes, continue with `stack-scaffold` in the same session.
  If `stack-scaffold` isn't available, read its `SKILL.md` from the installed skills folder
  (`.claude/skills/`, `.agents/skills/`, or the global equivalents).
- **Existing project**: for each approved change, use the layer skill for that area, one change at a time, confirming
  each.
- Newly installed skills may not be picked up by the running session. Read their `SKILL.md` directly by path.

## Rules

- The person decides. Recommend clearly, then ask.
- Don't re-argue an area the person has already decided; check it fits and record it.
- `not-needed` is an answer. Don't raise that area again unless asked.
- Prices and limits come from the providers' pages, with the date. Never invent them.
- Keep the conversation moving: about four questions per message at most.
