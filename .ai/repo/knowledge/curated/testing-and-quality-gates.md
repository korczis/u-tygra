---
schema: knowledge/v1
id: testing-and-quality-gates
kind: knowledge
class: fact
title: "Both Pages deploys wait for Playwright with a new-code coverage gate, responsive/a11y checks, Firebase rules tests and the Flowbite Pro kit, then Playwright checks production"
description: "Before claiming a change is tested, or when reading a red or green CI badge."
status: verified
epistemics: observed
date: 2026-11-30
tags:
  - testing
  - ci
  - quality
provenance:
  origin: authored
  derived_from:
    - file:playwright.config.ts
    - file:package.json
    - file:Makefile
    - file:.githooks/pre-commit
    - file:.githooks/pre-push
    - file:.github/workflows/aiad-integration.yml
    - file:tests/template-consistency.sh
    - file:tests/fixtures.ts
    - file:tests/coverage/coverage.mjs
    - file:tests/coverage/coverage.test.mjs
    - file:tests/responsive.spec.ts
    - file:tests/firebase/rules.test.mjs
    - file:tests/production/production.spec.ts
    - file:.github/workflows/pages.yml
    - file:.gitlab-ci.yml
    - commit:db7d3bfb9689961ff46de592e4c54ae53267bce5
    - commit:c8b19e58d9b2acf8d5bbc36f0509e83275eec215
    - commit:bee21936b948f2f85afcf13b14f820b4672b90d5
---

# What gates a deploy, and how to run it

Until 2026-11-30 no pipeline ran the Playwright suite: `aiad-integration.yml` named an
`e2e-tests` job that did not exist (c8b19e5), GitHub rejected the file on every push, and both
Pages deploys went ahead on `zola check` alone. Six specs had gone stale unnoticed. That history
is why every gate below blocks the deploy rather than reporting beside it.

## Suites

| Suite | Runs | Command |
|---|---|---|
| Playwright, real Chromium (`tests/*.spec.ts`, `zola serve` on 1111) | E2E, display shell, consent, offline, responsive/a11y (7 pages x 5 widths, axe WCAG 2.2 AA) | `npx playwright test` |
| New-code coverage gate | every changed line of `static/**` scripts ran, inline template scripts exempted with a reason naming a spec | `npm run test:coverage` |
| The gate's own regression suite | each hole an adversarial review reproduced | `npm run test:gate` |
| Firebase rules (`tests/firebase/`, emulators, demo project) | staff-only writes via `admins/{uid}`, public announcement | `npm run test:rules` (needs Java) |
| Production (`tests/production/`, `playwright.production.config.ts`) | served revision, live tap list, consent default, no overflow, kiosk, admin | `PRODUCTION_URL=... npx playwright test --config playwright.production.config.ts` |
| `tests/template-consistency.sh` | navbar/footer per built page | after `zola build` |
| Flowbite Pro | kit signals, licence fingerprints | `make design-kit` |

Specs import `test` from `tests/fixtures.ts`; the fixture records the coverage the gate reads.
`make verify` runs quality-check, coverage and design-kit together.

## CI

- GitHub: `pages.yml` calls `aiad-integration.yml` (content, build, HTML, SEO, a11y, links,
  E2E + gate, Firebase rules, design kit + licence); `build` needs it, writes
  `public/revision.txt`, `deploy` holds the only Pages permissions, and `verify` waits for
  production to serve the commit and runs the production spec.
- GitLab: `e2e`, `firebase-rules` and `design-kit` gate `pages`; `verify` follows. The licence
  judge runs only on GitHub, which holds `MAJORDOMUS_KIT_EVIDENCE_FLOWBITE_PRO`.
- The gate measures from the revision production serves (`revision.txt`), so a red push is
  judged again by the next push; `tests/coverage/BASELINE` (276ed58) stands in until production
  serves a `revision.txt`.

## Hooks (`core.hooksPath .githooks`)

- pre-commit: the local Zola equals `.zola-version` (the one CI tests and deploys with: on
  2026-11-30 a template that built on a local 0.23.4 failed CI's 0.22.1), `zola check` (its exit
  code now stops the commit; it used to be swallowed by a
  pipe into `tail`), UTF-8, Flowbite JS scope, secrets, diacritics, no `\uXXXX`, `majordomus
  doctor`.
- pre-push: `majordomus finish --check`, `majordomus design kit --check`.
- Both refuse with an install hint when `majordomus` is missing.

## Known gaps

- Inline `<script>` blocks (kiosk.html ~1000 lines) cannot be measured; changed lines there
  need an exemption naming a spec. Moving them into `static/js/` would make them measurable.
- The service worker runs where `page.coverage` cannot see it (and controls no page: see
  `gotchas.md`).
- Only the display, consent and offline specs stub the network; the rest read the live Sheet.
