# Comparing options

How to decide an open area. Use it for every area marked "always discussed" in `catalog.md`, and for any fixed
default the person wants to reconsider.

## Steps

1. **Check the area is needed.** If the project doesn't need it, propose `not-needed` and move on.
2. **Pick two to four real candidates** from `catalog.md`, plus any option outside the usual stack that is clearly
   better for this project (mark it "outside your usual stack").
3. **Look up live prices** only for: data, email, storage, hosting (when being compared), log destination. Use the
   providers' official pricing pages. Note the date.
4. **Compare in one short table** with the criteria below.
5. **Recommend one**, with the two or three reasons that decided it, and what would make you choose differently.
6. **Ask.** The person decides. Record the answer (see `stack-md.md`).

## Criteria

Use the same criteria every time, in this order:

| Criterion | What to say |
|---|---|
| Cost | Monthly cost at three sizes: proof of concept, launch, growth. Define the sizes in the project's terms (e.g. "launch: ~1k users, 10k emails/mo"). |
| Free tier | What it covers and where it ends |
| Setup time | Rough: minutes, an hour, a day |
| Local development | Can it run or be faked locally? Offline? |
| Fit | How it works with choices already made (e.g. on Convex: Convex storage and components are cheaper to add) |
| Lock-in | What leaving would cost later |

## Table format

```markdown
| | Resend | Amazon SES |
|---|---|---|
| Cost (PoC / launch / growth) | $… / $… / $… | $… / $… / $… |
| Free tier | … emails/mo | … |
| Setup | minutes | an hour+ (domain, sandbox exit) |
| Local dev | test mode | sandbox |
| Fit | React Email first-party | React Email works (render to HTML) |
| Lock-in | low | low |

Prices checked YYYY-MM-DD from each provider's pricing page.
```

(Numbers above are placeholders showing the format. Always look them up.)

## Order of discussion

Decisions depend on each other. Discuss in this order and skip what doesn't apply:

1. Project tier and platforms
2. Hosting (only if there's a reason to compare)
3. Data
4. Auth
5. Backend and API layer
6. Web UI, then native UI
7. Email, storage, AI
8. Log destination
9. Effect, validation alternatives (only if relevant)
10. Design skills (UI projects)

Group small, related questions into one message. Don't ask more than about four things at once.

## Keep it honest

- Say when two options are close and either is fine.
- Don't invent prices or limits. If a page can't be read, say so and give the URL.
- Don't push a migration in an existing project. Show the cost of changing next to the benefit.
