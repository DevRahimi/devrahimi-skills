# {{project}}

## Stack

- Decisions and their reasons are in `docs/stack.md`. Read its YAML block before adding a library or changing a
  pattern; change it only with the person's approval.
- pnpm + Turborepo. Apps in `apps/` ({{apps}}); shared packages in `packages/` ({{packages}}), named
  `{{scope}}/<name>`. Internal packages export TypeScript source; no build step.
- Shared dependency versions live in the catalog in `pnpm-workspace.yaml` (`"catalog:"`). Use pnpm only.
- Env: each variable is declared in the `.env.schema` of the app or package that reads it. Code imports `ENV` from
  that package's generated `./env`, never `process.env`.

## Read before changing

| Doc | Applies when you touch |
|---|---|
| `docs/data-and-server.md` | {{data-paths}} |

Keep each doc true: a change to a pattern updates its doc in the same commit.

## Where things go

- The root holds only `README.md`, `AGENTS.md`, `CLAUDE.md` and config files. Documents go in `docs/`.
- New app: `apps/<name>`. Shared code: `packages/<name>` with its own `package.json`.
- One of each: one validation library, one lint/format set, one data-fetching approach (see `docs/stack.md`).

## Before committing

- `pnpm check` (lint, format, types) and `pnpm build` pass.
- Changed a `.env.schema`? Run `pnpm env:generate` and commit the generated files.
