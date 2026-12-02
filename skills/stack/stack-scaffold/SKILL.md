---
name: stack-scaffold
description: Builds a new pnpm + Turborepo monorepo from an agreed docs/stack.md - root config from templates, apps created with their official CLIs (TanStack Start, Next.js, Expo, Hono, Convex), then each stack-* layer skill in order, AGENTS.md, and a verification gate (install, types, lint, build, dev). Use after stack-advisor agrees a stack, when asked to "scaffold from docs/stack.md", to resume a scaffold that stopped part way, or to check what the default monorepo layout is.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Stack scaffold

Turns an agreed `docs/stack.md` into a working monorepo: root files, apps from official CLIs, packages and wiring
through the `stack-*` layer skills, project docs, then checks it all runs. It owns the keys `project`, `layout`,
`package-manager` and `monorepo`. It doesn't choose anything (that is `stack-advisor`) and doesn't hold library
wiring (that is in each layer skill).

| File | Use |
|---|---|
| [references/layout.md](references/layout.md) | The monorepo spec: tree, names, exports, pnpm, turbo, TypeScript |
| [references/apps.md](references/apps.md) | Official create commands and flags, and clean-up after each |
| `assets/` | Root templates with `{{project}}`, `{{scope}}`, `{{pnpm-version}}` and AGENTS.md placeholders |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `project`, `layout`, every key under `decisions`, `deferred`.
   No `docs/stack.md` → run `stack-advisor` first. A key the steps need that is missing or `deferred` → decide it
   with `stack-advisor` before that step; never guess.
2. Check the folder. Empty (apart from `docs/`) → new scaffold. Not empty → this is a resume: see Resume.
3. Check tools: `node --version` (22 or newer), `pnpm --version`. Use pnpm for everything.
4. Ask once about git: hooks (`tooling.git-hooks: lefthook`) need a repository, so offer `git init` now, with no
   commit. A first commit only happens at the end, if the person wants it.
5. Find the layer skills this stack needs (one per decided area). Loaded skills can be used directly. A skill that
   isn't loaded: read its `SKILL.md` by path from `.claude/skills/<name>/`, `.agents/skills/<name>/`, or the global
   equivalents (`~/.claude/skills/`, `~/.agents/skills/`). Newly installed skills often aren't picked up by a running
   session, so reading by path is normal. A skill that isn't installed at all: tell the person and offer
   `pnpm dlx skills add DevRahimi/devrahimi-skills --skill <name> -a claude-code -a codex -a cursor -y`; install only
   on yes.

## Steps

Tell the person which step you're on. Each step finishes (including its own checks) before the next starts.

1. **Plan.** From `layout`, list the apps and packages to create, and the layer skills in run order (step 7). Show it
   in a few lines.
2. **Root files** from `assets/`, replacing placeholders (`{{project}}` = `project.name`, `{{scope}}` =
   `layout.scope`, `{{pnpm-version}}` = output of `pnpm --version`):
   - `pnpm-workspace.yaml`, `package.json`, `turbo.json`, `tsconfig.json`, `gitignore` → `.gitignore`,
     `packages/config/package.json`, `packages/config/tsconfig.base.json`.
   - In `package.json`, keep only the `dev:<app>` scripts for apps in `layout.apps` and the `db:*` scripts only when
     `layout.packages.db` exists.
   - Then `pnpm add -D -w turbo typescript --save-catalog` for the root tooling.
   - No `.npmrc`: pnpm reads `nodeLinker` and other settings from `pnpm-workspace.yaml` only (pnpm section of
     [layout.md](references/layout.md)).
3. **Apps** with their official CLIs, straight into `apps/<name>`, following [apps.md](references/apps.md): web
   (TanStack Start or Next.js), server (Hono, only with `backend: hono`), native (Expo, only with `native`), and Convex
   in `packages/backend` when `backend` has `convex`. Run each CLI's `--help` first; flags change. Then the
   clean-up in "After each CLI": names `@<project>/<folder>`, no nested lockfiles, workspace files or git, shared
   dependencies in the catalog.
4. **Package skeletons** for every entry in `layout.packages` other than `config` and `backend`: `package.json`,
   `tsconfig.json` and `src/index.ts` from the skeleton in [layout.md](references/layout.md). Their contents come from
   the layer skills in step 7.
5. **Install**: `pnpm install` from the root. Builds blocked by pnpm's install-script check → show the list, approve
   only what the person accepts (`pnpm approve-builds <pkg>…`).
6. **Tooling and logging.** Run `stack-tooling` (Ultracite, hooks, root lint/format/check scripts). Then
   `stack-logging` where `decisions.logging` uses evlog (it runs `evlog init`). Both write their own sections into
   `AGENTS.md`; leave those as written.
7. **Layer skills** in this order, each only if its area is decided and not `not-needed`:
   `stack-env` → `stack-db` → `stack-auth` → `stack-api` → `stack-data` (with `stack-validation`, and `stack-effect`
   when used) → `stack-ui-web` / `stack-mobile` / `stack-ui-native` → `stack-email` / `stack-storage` / `stack-ai` →
   `stack-deploy`. Follow each skill's own Before you start, Steps, Check and Record. Run `pnpm install` again when a
   skill adds dependencies, before its checks.
8. **AGENTS.md and CLAUDE.md.** Fill `assets/AGENTS.md`: `{{apps}}` and `{{packages}}` from `layout` (path list),
   `{{data-paths}}` with the real folders `docs/data-and-server.md` covers (server functions, routes, query and
   mutation files). Add its sections at the **top** of the existing `AGENTS.md`, above the Ultracite and evlog blocks,
   without changing those blocks. Keep our part under ~40 lines. Write `CLAUDE.md` containing only `@AGENTS.md`
   (if it exists with other content, ask before replacing).
9. **Docs.** `docs/data-and-server.md` comes from `stack-data` with the project's real paths. Check it exists and the
   paths in it exist. Write a short root `README.md`: what the project is (one line from `docs/stack.md`), how to set
   it up (`pnpm install`, where local env values go, `pnpm dev`), and links to `docs/`.
10. **Verification gate** (see Check). Fix every failure, rerun the gate, and only then report done.
11. **Git.** If the person wants it: `git init` (if not done), then a first commit of everything. Don't push.

## Resume ("scaffold from docs/stack.md")

Read `docs/stack.md`, then look at the folder to see which steps are done (root files, each app folder, package
skeletons, lint config, each layer skill's Record entry under `## Changes`). Show the person what is done and what's
left, and continue from the first unfinished step. Never re-run an app CLI over an existing app folder. If code
disagrees with `docs/stack.md`, point it out and ask which is right before continuing.

## Rules

- Follow [layout.md](references/layout.md) unless `layout` in `docs/stack.md` says otherwise.
- Apps come from official CLIs; no scaffolder or starter repo, no copying from other projects.
- No versions typed by hand. Install latest at run time; shared dependencies go in the catalog.
- No silent installs of skills or packages outside the chosen stack.
- Don't overwrite files written by Ultracite, evlog or app CLIs; add to them.
- Every new file at the root must be config or one of `README.md`, `AGENTS.md`, `CLAUDE.md`. Documents go in
  `docs/`.
- Delete anything temporary made while scaffolding (scratch folders, sample output).

## Check

Run from the root, in order. All must pass before reporting done.

| Command | Passing looks like |
|---|---|
| `pnpm install` | completes; no nested lockfiles; no unapproved install scripts left |
| `pnpm env:generate` | succeeds; running it twice changes nothing |
| `pnpm check-types` | every package passes |
| `pnpm check` | lint and format check pass (`stack-tooling`) |
| `pnpm build` | every app builds |
| `pnpm dev:<app>` for each app, one at a time, in the background | web/server: the dev URL answers (e.g. `curl -sf <url>` gets 200 or the app's normal redirect); native: Metro reports it is ready; Convex: functions push. Stop each process afterwards. |

A step that needs something only the person can give (a secret, a cloud login) is reported as blocked with exactly
what's needed, not skipped silently.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: confirm `project`, `layout` (paths actually created), `package-manager: pnpm`, `monorepo: turborepo`.
- Under `## Changes`: `- YYYY-MM-DD: scaffolded by stack-scaffold (apps: web, native; packages: db, auth, ui,
  config).` Each layer skill adds its own line.
- Anything deferred or blocked during the scaffold goes into `deferred` or a short `## Open items` section.
