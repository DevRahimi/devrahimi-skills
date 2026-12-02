# Interview: new projects

Ask about the product, not the tools. Tools follow from the answers. Ask a few questions at a time, skip anything an
earlier answer already settled, and stop asking once every needed area can be decided.

## Round 1: always

1. **What is it?** One or two sentences: what it does and who uses it.
2. **Proof of concept or real product?** (`project.tier`) A proof of concept optimises for speed and zero cost; a
   product for running costs, reliability and room to grow.
3. **Where does it run?** Web, mobile (iOS/Android), or both. (`project.platforms`)
4. **Name?** For the folder and package scope.

## Round 2: shape of the product

Ask only what isn't clear yet.

| Question | Decides |
|---|---|
| Do users sign in? Organizations or teams? Social sign-in? | `auth` |
| Does data change live between users (chat, collaboration, dashboards that update themselves)? | `database` (Convex lean), `data-fetching` |
| Is the data relational with reporting or complex queries? | `database` (Postgres lean) |
| Will anything other than this app call the backend (mobile app, third parties, a public API)? | `backend`, `api` |
| Long-running jobs, websockets, or webhooks from other services? | `backend` (Hono?), `hosting` |
| Does it send email? Roughly how many per month? | `email` |
| Do users upload files? What kind and how big? Downloaded often? | `storage`, `hosting` |
| Any AI features? | `ai` |
| How distinctive does the UI need to be? Mostly forms and tables, or a highly visual site? | `web-ui` |
| Budget sensitivity: is a $20–50/mo bill at launch fine? | every cost comparison |
| Expected scale in the first year (users, requests, data)? | cost sizes for comparisons |

## Round 3: decisions

Follow the order in `evaluate.md`. For each area the project needs: compare, recommend, ask.

## Round 4: skills

After the stack is agreed, show the skills to install (see `SKILL.md`, "Skills to install") and ask which to install.

## Tips

- If the person already knows what they want for an area, confirm it fits and record it; don't re-argue it.
- If an answer is "not sure", choose what keeps options open and say so (e.g. `deferred` for payments).
- Summarise the agreed stack in one table before writing `docs/stack.md`.
