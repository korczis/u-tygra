---
id: project.new-code-tested
version: 1
kind: rule
title: Every line a change adds runs under the end-to-end tests in a real browser
description: A change to the site's scripts (static/**, scripts/**, inline template scripts) ships with Playwright tests that run every line it adds or modifies in real Chromium; tests/coverage/coverage.mjs, measured from the revision production serves, refuses a changed line no test ran unless it carries a reason naming the spec that checks it, and CI blocks both deployments on it.
statement: Cover every line a change adds or modifies in static/**/*.{js,mjs,cjs} (vendor excepted) with Playwright tests that run it in real Chromium (V8 coverage recorded by tests/fixtures.ts), scripts/**/*.{mjs,cjs} with runs under NODE_V8_COVERAGE, and keep inline template scripts unchanged or exempted; keep tests/coverage/coverage.mjs green, measured from the revision production serves, before either Pages deployment; a line that cannot run under the tests carries `// untested: <reason>` naming the spec that checks it (or a block of at most 40 lines between `// untested-begin: <reason>` and `// untested-end`), and every exemption is listed in every run.
status: active
class: blocking
depends_on: []
tags: [testing, coverage, e2e, playwright, quality]
---

# Rationale

Owner order of 2026-11-22: every change ships tests that run every line it adds or modifies; UI
and browser code is covered by real end-to-end Playwright tests in a real browser, enforced by a
gate rather than advised.

The first run of the gate here showed why. Until 2026-11-30 the Playwright suite ran in no
pipeline: `aiad-integration.yml` named a job that did not exist and failed on every push since
March while both deployments went ahead, six specs had gone stale against the pages they test,
and a consent banner covering the admin's Save button went unnoticed. The gate's first reading
of the Flowbite Pro migration named five lines of `display-shell.js` and `sw.js` no test ran.

# Required behaviour

- Every spec imports `test` and `expect` from `tests/fixtures.ts`, never from
  `@playwright/test`; the fixture records V8 block coverage of every `/<path>.js|mjs|cjs` the site
  serves, on every page of the test's context (popups and `newPage()` included), across
  navigations, when `E2E_COVERAGE=<dir>` is set.
- Judged: `static/**/*.{js,mjs,cjs}` except `static/js/vendor/`, by the browser reading;
  `scripts/**/*.{mjs,cjs}` by `NODE_V8_COVERAGE`; the inline `<script>` blocks of
  `templates/**/*.html` and `static/**/*.html`, which no reading can map to template lines, so
  every changed code line there needs a reason (or a move into `static/js`).
- A line is covered only when every code character V8 measured on it ran: a branch, a ternary
  arm or a callback on the same line that never ran makes the line uncovered. Comments are found
  by a lexer, so code after a leading `/* ... */` is judged.
- The change is the diff from the merge base of HEAD and `COVERAGE_BASE`. CI sets it to the
  revision production serves (`revision.txt`, written by both Pages builds), so a red push is
  judged again by the next push rather than shipped by it; a pull or merge request uses its
  target. `tests/coverage/BASELINE` (276ed58, the last commit before the gate) stands in while
  production serves no `revision.txt`. Under CI a missing, all-zero or unknown base is refused.
  The diff is taken with `--text --no-renames` and unquoted paths: binary attributes, renames
  out of `vendor/` and non-ASCII names do not hide a change.
- An exemption is `// untested: <reason>` whose reason names an existing `tests/*.spec.ts` (or
  `tests/**/*.test.mjs`) that checks the line some other way, or a block of at most 40 lines
  between `// untested-begin: <reason>` and `// untested-end`. Every exemption is listed in
  every run. Code that runs where `page.coverage` cannot see it (the service worker) is the case
  this exists for.
- `tests/coverage/coverage.test.mjs` is the gate's own regression suite: each hole an
  adversarial review reproduced on 2026-11-30 is a case it must refuse.
- CI: `aiad-integration.yml` job `e2e-tests` (built CSS matches its sources, Playwright with
  coverage, the gate's suite, the gate) gates `pages.yml`'s deploy; `.gitlab-ci.yml` job `e2e`
  gates GitLab Pages the same way. After each deploy a `verify` job waits for production to serve
  the commit and runs `tests/production/` on it.

# Failure behaviour

`tests/coverage/coverage.mjs` exits 1 and names every changed line no test ran
(`<file>:<line>: never ran under the tests: <code>`), every refused exemption, and a missing
reading or base; neither deployment runs.

# Verification

```sh
node --test tests/coverage/coverage.test.mjs   # the gate refuses what it must
make coverage            # npm run test:coverage: Playwright with E2E_COVERAGE, then the gate
make verify              # quality-check + coverage + design-kit, what CI gates the deploy on
```
