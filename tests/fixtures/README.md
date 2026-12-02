# Advisor test fixtures

Made-up projects for checking that `stack-advisor` still recommends what it should after the catalog, criteria or
vocabulary change. They are not tests a machine runs: run each one by hand in a fresh agent session and compare.

## How to run one

1. Open an empty folder (for 4, the folder the fixture describes how to create) in a fresh session with
   `stack-advisor` installed.
2. Paste the fixture's **Brief** as the first message. Answer follow-up questions from the fixture's **Answers**
   section; anything not covered, answer "no preference".
3. Stop when the advisor shows the agreed stack (before scaffolding), and compare with **Expected**.

A run passes when:

- every **Fixed** item is applied without discussion,
- every **Discussed** area is compared and asked about (not silently defaulted),
- every **Not raised** area is left out or proposed as `not-needed` without a comparison,
- the decisions match **Expected decisions** (an alternative is fine only if the advisor gives a reason that follows
  from the answers),
- live prices are looked up only for the areas listed under **Priced**,
- no skill is installed before the person approves the list.

Delete anything a run creates once compared.

| Fixture | Covers |
|---|---|
| [01-web-poc.md](01-web-poc.md) | Proof of concept: leans, minimal discussion |
| [02-web-saas.md](02-web-saas.md) | Web product: data, auth, email, storage all discussed |
| [03-web-and-mobile.md](03-web-and-mobile.md) | Web + Expo: API layer question, native UI |
| [04-existing-repo.md](04-existing-repo.md) | Investigate mode: detection and conflicts |
