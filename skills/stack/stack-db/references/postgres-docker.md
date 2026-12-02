# Local Postgres with Docker

For `database.local: docker`. Works with any production Postgres (Neon, Supabase, other). Docs:
<https://hub.docker.com/_/postgres>, <https://docs.docker.com/compose/>. Checked 2026-12-02.

## Setup

1. Check Docker is installed and running (`docker info`). If not, ask the person to install Docker Desktop or
   OrbStack; don't install it for them.
2. Create `docker-compose.yml` in `packages/db` (Compose also accepts `compose.yaml`; use one name):

   ```yaml
   services:
     postgres:
       image: postgres:<major>          # same major version as production
       restart: unless-stopped
       ports: ["5432:5432"]
       environment:
         POSTGRES_USER: postgres
         POSTGRES_PASSWORD: postgres
         POSTGRES_DB: example-app
       volumes: [pgdata:/var/lib/postgresql/data]
       healthcheck:
         test: ["CMD-SHELL", "pg_isready -U postgres"]
         interval: 2s
         retries: 15
   volumes:
     pgdata:
   ```

   Look up the production provider's Postgres major version and use that tag. Check the image page for the data
   directory path of that major; it has changed between majors.
3. Use the project name for `POSTGRES_DB` and a `name:` at the top of the file if several projects run on one machine.
   Change the host port (e.g. `5433:5432`) if 5432 is taken.
4. Scripts in `packages/db/package.json`, and filtered ones at the root:

   ```json
   "db:start": "docker compose up -d --wait",
   "db:stop":  "docker compose down",
   "db:reset": "docker compose down -v && docker compose up -d --wait"
   ```

   `--wait` returns once the healthcheck passes, so a following `db:migrate` doesn't race the container.
5. Local value in `packages/db/.env.local`:
   `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/example-app`. The schema item stays sensitive.
6. Driver: `drizzle-orm/node-postgres` (`pg`) or `drizzle-orm/postgres-js` (`postgres`), see
   [drizzle.md](drizzle.md). If production is Neon, see [postgres-neon.md](postgres-neon.md#local-and-production)
   for using one driver against both.

## Rules

- Never used as a production database. The credentials are local-only defaults.
- `db:reset` deletes the volume; say so before running it.
- Don't make `dev` start Docker silently. A `predev` hint or the README says to run `pnpm db:start` first, or the root
  `dev` task depends on it when the person wants that.
- Tests that need a database use a separate database name or container, not the dev data.

## Check

- `pnpm db:start` exits 0; `docker compose ps` shows the service healthy.
- `pnpm db:migrate` (or `db:push`) applies against it.
- `pnpm db:stop` stops it; the data survives a restart.
