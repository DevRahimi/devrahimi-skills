# Ultracite

Ultracite sets up the lint/format set, its presets, git hooks and agent rules with one command. Run it from the repo
root. Re-check flags at run time: <https://www.ultracite.ai/docs/setup>, `pnpm dlx ultracite init --help`.

## `ultracite init` flags (checked 2026-12-02)

| Flag | Values | Use here |
|---|---|---|
| `--linter` | `oxlint` · `biome` · `eslint` | From `tooling.set` |
| `--pm` | `pnpm` (and others) | Always `pnpm` |
| `--frameworks` | space-separated presets: `react`, `next`, `tanstack`, `react-native`, `drizzle`, `vitest`, `playwright`, … | Only presets that apply to the whole repo |
| `--workspace-framework` | `<path>=<framework>`, space-separated | One per workspace and preset; writes a workspace config that extends the root one |
| `--agents` | `universal`, `claude`, `codex`, `cursor-cli`, … | `universal`: writes rules into `AGENTS.md` |
| `--editors` | `universal`, `vscode`, `cursor`, `zed`, … | Only if the person wants editor settings |
| `--hooks` | `claude`, `codex`, `cursor`, `copilot`, … | Agent hooks; off unless the person opts in |
| `--integrations` | `husky` · `lefthook` · `lint-staged` · `pre-commit` | `lefthook` when `git-hooks: lefthook` |
| `--js-plugins` | a fixed list (e.g. `@shadcn/lint`, `eslint-plugin-jsdoc`) | Oxlint only; optional |
| `--type-aware` | — | Type-aware rules; also turns on `strictNullChecks` in tsconfig files |
| `--install-skill` | — | Only if the Ultracite skill was approved |
| `--skip-install` | — | Not normally needed |
| `--yes`, `-y` | — | Non-interactive; also skips the tsconfig confirmation for `--type-aware` |
| `--quiet` | — | Warnings and errors only |

Sources: <https://www.ultracite.ai/docs/setup>, <https://www.ultracite.ai/docs/usage>.

## What init writes (checked 2026-12-02)

| Item | Detail |
|---|---|
| Root config | `oxlint.config.ts` + `oxfmt.config.ts`, or `biome.jsonc`, or `eslint.config.mjs` + `prettier.config.mjs` + Stylelint config |
| Workspace configs | One per `--workspace-framework` path, extending the root config. An existing workspace config is left unchanged and init prints the presets to add. |
| `AGENTS.md` | Rules appended as a block headed `# Ultracite Code Standards`, below existing content. Re-running init replaces the block in place. |
| `CLAUDE.md` | Only with `--agents claude`, and only if the file exists: adds an `@AGENTS.md` import. Our `CLAUDE.md` already is `@AGENTS.md`. |
| Root scripts | `check: ultracite check`, `fix: ultracite fix`, each only when no script of that name exists (from Ultracite's source, `packages/cli/src/initialize.ts`) |
| Lefthook | `lefthook.yml` with a `pre-commit` job running `ultracite fix {staged_files}` with `stage_fixed: true`; `prepare: lefthook install` in root scripts |
| Type-aware | `oxlint-tsgolint` added and `typeAware` set in `oxlint.config.ts` (Oxlint set) |

Sources: <https://www.ultracite.ai/docs/monorepos>, <https://www.ultracite.ai/docs/ai/rules>,
<https://www.ultracite.ai/docs/git-hooks>, <https://www.ultracite.ai/providers/oxlint>.

## Commands

| Command | Does |
|---|---|
| `pnpm exec ultracite check` | Lint and format check, no writes (with Oxlint it also runs `oxfmt --check`) |
| `pnpm exec ultracite fix` | Safe fixes and formatting |
| `pnpm exec ultracite fix --unsafe` | Also fixes that may change behaviour; review the diff |
| `pnpm exec ultracite doctor` | Checks the setup and tool versions |
| `pnpm dlx ultracite@latest upgrade` | Upgrades Ultracite and the linter to verified versions |

Unknown flags pass through to the underlying linter.

## Agent hooks (optional)

`--hooks <host…>` writes a hook config per host (Claude Code: `.claude/settings.json`; Cursor: `.cursor/hooks.json`;
Codex: `.codex/hooks.json`) that runs `ultracite fix --hook` on each file an agent edits. Left off by default because
it rewrites files mid-task; offer it, and add it later with `pnpm dlx ultracite init --hooks <host>` if wanted.
Source: <https://www.ultracite.ai/docs/ai/hooks> (checked 2026-12-02).

## Turborepo

Lint and format run once from the root, so `turbo.json` needs no lint task. If the person wants them cached through
turbo, Ultracite's monorepo docs show root tasks `"//#check": {}` and `"//#fix": { "cache": false }`.
