# devrahimi-skills

Agent skills installable with the skills CLI (`pnpm dlx skills add DevRahimi/devrahimi-skills`), listed on
skills.sh.

## Install

The stack skills' entry points, globally, for Claude Code, Codex and Cursor:

```bash
pnpm dlx skills add DevRahimi/devrahimi-skills --skill stack-advisor --skill stack-scaffold -g -a claude-code -a codex -a cursor
```

`stack-advisor` proposes the other `stack-*` skills a project needs and installs the approved ones into that project.

Other forms:

```bash
# every stack skill
pnpm dlx skills add DevRahimi/devrahimi-skills --skill 'stack-*' -g -a claude-code -a codex -a cursor

# update installed skills
pnpm dlx skills update
```

## Working on this repo

- Design: `PLAN.md`. Conventions for writing skills: `CONTRIBUTING.md`. Read both before adding or changing a skill.
- Skills live in `skills/<category>/<name>/`; `name` equals the folder and is unique across the repo.
- Skills are project-agnostic: never mention or rely on a real project. Examples use `example-app`.
- pnpm only; no pinned versions unless a vendor's docs require one.
- Before committing: `node scripts/validate-skills.mjs` passes.
