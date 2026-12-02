# Convex deploys

Convex hosts its own backend. It is deployed from the web app's build on the web host, so each web deploy pushes the
matching Convex functions first. Facts checked 2026-12-02; re-check at run time:
<https://docs.convex.dev/production/hosting/vercel>, <https://docs.convex.dev/cli/reference/env>.

## Deploy keys (on the web host, not in the repo)

| Key | Where to get it | Host environment |
|---|---|---|
| Production deploy key | Convex dashboard → production deployment settings | Production only, as `CONVEX_DEPLOY_KEY` |
| Preview deploy key | Convex dashboard → project settings | Preview only, as `CONVEX_DEPLOY_KEY` |

The person creates the keys and pastes them into the host's env settings (or pipes them to the host CLI) themselves.
With a preview key, each preview build gets its own Convex preview deployment named after the git branch.

## Build command

`convex/` lives in `packages/backend`, so the web app's build command changes into it, deploys, and runs the web
build with the deployment URL set. The form used by Convex's official monorepo template, in pnpm form:

```bash
cd ../../packages/backend && pnpm exec convex deploy --cmd 'cd ../../apps/web && pnpm build' --cmd-url-env-var-name <URL_VAR>
```

- `<URL_VAR>` is the item the web app's schema reads for the Convex URL (e.g. `CONVEX_URL`). The variable is set for
  the `--cmd` process, so Varlock picks it up (process env wins).
- Put it in the host config file: `buildCommand` in `apps/web/vercel.ts`, `[build] command` in `netlify.toml`, the
  build command in Workers Builds.
- The `convex` package must be a dependency of `packages/backend` (it is).
- Seed preview deployments with `--preview-run '<function>'` when the project has a seed function.

## Convex env values

Functions read values from Convex, not from the web host. Set them per deployment:

```bash
pnpm --filter @<project>/backend exec convex env set NAME 'value'          # dev deployment
pnpm --filter @<project>/backend exec convex env --prod set NAME 'value'   # production
```

Preview deployments start from the project's default environment variables (set in the dashboard per deployment
type). Pipe secrets the same way as for other hosts, e.g.
`… convex env --prod set NAME "$(APP_ENV=production pnpm exec varlock printenv NAME)"`.
