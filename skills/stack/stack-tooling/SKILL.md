---
name: stack-tooling
description: Sets up a project's one lint and format toolset (Oxlint + Oxfmt by default, or Biome, or ESLint + Prettier) through Ultracite, with lefthook git hooks, root lint/format/check scripts, and ESLint-only rules (Convex, Expo) loaded without adding a second linter. Use when scaffolding a project, adding or changing linting or formatting, setting up pre-commit hooks, turning off a noisy lint rule, or when a repo has two lint/format toolsets mixed.
license: MIT
metadata:
  author: DevRahimi
  version: "0.1.0"
---

# Tooling: lint, format, git hooks

Sets up exactly one lint and format set per project through Ultracite, the git hooks that run it, and the root
scripts. It leaves type checking to TypeScript (`check-types` per package, wired by `stack-scaffold`) and the content
of `AGENTS.md` outside Ultracite's own block to `stack-scaffold`.

| Reference | Use |
|---|---|
| [oxlint-oxfmt.md](references/oxlint-oxfmt.md) | Default set: files, rule overrides, type-aware rules, ESLint-only plugins through JS plugins |
| [biome.md](references/biome.md) | Biome set |
| [eslint-prettier.md](references/eslint-prettier.md) | ESLint + Prettier set |
| [ultracite.md](references/ultracite.md) | `ultracite init` flags, what it writes, upgrade, agent hooks |

## Before you start

1. Read the YAML block of `docs/stack.md`. Keys used: `decisions.tooling` (`set`, `via`, `git-hooks`), `layout`,
   `decisions.web`, `decisions.native`, `decisions.backend`, `decisions.orm`, `decisions.web-ui`.
2. `tooling` missing or listed in `deferred` → decide it first with the `stack-advisor` skill (its comparison method).
   `tooling: not-needed` → confirm with the person before adding anything.
3. Check the current Ultracite docs before running anything: <https://www.ultracite.ai/docs/setup> and
   <https://www.ultracite.ai/docs/monorepos>, plus `pnpm dlx ultracite init --help`. Flags and file names change.
4. Look for lint/format config already in the repo (`eslint.config.*`, `.eslintrc*`, `.prettierrc*`,
   `prettier.config.*`, `biome.json*`, `.oxlintrc.json`, `oxlint.config.*`, `oxfmt.config.*`, `.oxfmtrc*`). If they
   belong to a different set than `tooling.set`, stop and ask which is right. Never run two sets side by side, and
   never migrate an existing set unless the person asks.
5. `git-hooks: lefthook` needs a git repository. If there is no `.git`, ask the person to allow `git init` now (no
   commit). Without it, the `prepare` script Ultracite adds (`lefthook install`) exits with status 128 and
   `pnpm install` fails (observed 2026-12-02). If they decline, set `git-hooks: none` with their approval.

## Steps

1. **Pick the linter flag** from `tooling.set`:

   | `tooling.set` | `--linter` | Reference |
   |---|---|---|
   | `oxlint-oxfmt` | `oxlint` | [oxlint-oxfmt.md](references/oxlint-oxfmt.md) |
   | `biome` | `biome` | [biome.md](references/biome.md) |
   | `eslint-prettier` | `eslint` | [eslint-prettier.md](references/eslint-prettier.md) |

2. **Map workspaces to framework presets** from `layout` and the decisions. Each pair becomes a
   `--workspace-framework <path>=<framework>` value, so React rules don't run on the Hono server or the db package:

   | Workspace | Presets |
   |---|---|
   | `apps.web`, `web: tanstack-start` | `react`, `tanstack` |
   | `apps.web`, `web: nextjs` | `react`, `next` |
   | `apps.native` | `react-native` |
   | `packages.ui` | `react` |
   | `packages.db` (`orm: drizzle`) | `drizzle` |
   | `apps.server`, `packages.api`, `packages.auth`, `packages.backend` | none (root config only) |

   Root-wide presets (`--frameworks`) only for tools used everywhere, such as `vitest`. Check the preset names
   against the docs' current list.
3. **Write the root scripts before running init.** Ultracite adds `check` and `fix` only when the root
   `package.json` has no script of that name and leaves an existing one alone (checked 2026-12-02 in Ultracite's
   source). Set:

   ```json
   "lint": "ultracite check",
   "format": "ultracite fix",
   "check": "ultracite check && turbo run check-types"
   ```

   Add `turbo run test` to `check` once the project has tests. Ultracite adds `fix` itself.
4. **Run init from the repo root** (one config at the root covers the monorepo):

   ```bash
   pnpm dlx ultracite init --linter oxlint --pm pnpm --integrations lefthook --type-aware \
     --agents universal --workspace-framework apps/web=react apps/web=tanstack --yes
   ```

   - `--agents universal` writes Ultracite's rules into `AGENTS.md` (every `--agents` value does).
   - Drop `--integrations lefthook` when `git-hooks: none`.
   - Agent hooks (`--hooks claude codex cursor`) stay off by default. Offer them: they run `ultracite fix` on every
     file an agent edits. Add only if the person says yes.
   - `--editors` (e.g. `universal` for VS Code-based editors) only if the person wants editor settings written.
   - `--install-skill` only if the Ultracite skill was approved in the advisor's skill list.
   - Details and the full flag list: [ultracite.md](references/ultracite.md).
5. **Review what init wrote**: the config files for the set, workspace configs, `lefthook.yml`, the
   `# Ultracite Code Standards` block in `AGENTS.md`, root `devDependencies`, the `prepare` script, and
   `strictNullChecks` in tsconfig files (from `--type-aware`). Make sure the hook command runs through pnpm, not
   `npx`.
6. **Ignore generated code** in the root config: `routeTree.gen.ts`, `convex/_generated`, Drizzle migrations,
   `.expo`, build output. Ultracite's core ignore list covers some; add the rest.
7. **ESLint-only rules** (Convex, Expo): follow the set's reference. With Oxlint they load as JS plugins; with Biome
   they can't load, so they're skipped. Never add ESLint next to Oxlint or Biome.
8. **Format the scaffold once**: `pnpm format`, then `pnpm lint`.
9. **Noisy rules**: if a rule fires many times on code that is correct for this project, ask the person, then turn it
   off in the project config (after the presets, so it wins) with a one-line comment, and record it (see Record).

## Rules

- One set per project. Lint and format run once from the root, not per package.
- Ultracite stays the entry point. Change rules in the project config; don't remove presets or replace Ultracite's
  config files with hand-written ones.
- Never edit inside Ultracite's `# Ultracite Code Standards` block in `AGENTS.md`. Re-running init replaces that
  block in place, so project sections go outside it.
- Disable a rule for one line only with a reason on the same comment. Rules off for the whole project are recorded in
  `docs/stack.md`.
- Don't bypass the hooks (`--no-verify`) unless the person asks.
- Upgrades: `pnpm dlx ultracite@latest upgrade` from the root, then run Check again.

## Check

| Command | Passing looks like |
|---|---|
| `pnpm lint` | exit 0, no errors |
| `pnpm check` | lint, format check and every package's `check-types` pass |
| `pnpm exec ultracite doctor` | no problems reported |
| `pnpm exec lefthook run pre-commit` (when hooks are on and something is staged) | runs `ultracite fix` on staged files, exit 0 |

Fix failures before reporting done. A failure from a rule that looks wrong for the project goes to the person (step
9), not into a blanket disable.

## Record

In `docs/stack.md`, with the person's approval:

- YAML: `decisions.tooling` with `set`, `via: ultracite`, `git-hooks`.
- Section `## Lint and format`: the set, why, and a list of rules turned off, each with its reason. Plugins skipped
  (e.g. Convex rules under Biome) are listed too.
- A dated line under `## Changes`, e.g. `- 2026-12-02: tooling set up by stack-tooling (oxlint-oxfmt via ultracite,
  lefthook).`
