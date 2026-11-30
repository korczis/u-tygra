---
schema: knowledge/v1
id: deployment-topology
kind: knowledge
class: fact
title: "main is the trunk that deploys to both Pages hosts; master on both remotes is an unrelated 2024 prototype history"
description: "Before pushing, opening a merge request, or diagnosing what a Pages URL is serving."
status: verified
epistemics: observed
date: 2026-11-30
tags:
  - delivery
  - git
  - ci
provenance:
  origin: authored
  derived_from:
    - file:.github/workflows/pages.yml
    - file:.gitlab-ci.yml
    - file:Makefile
    - file:zola.toml
    - commit:7c2cd6c9442deae452288293a1104080f676ccd6
    - commit:276ed58dfac13b42e1d0e65b86c494c38f9838b2
    - commit:b853eb3022adc97d36a78034531217d8f163ad18
relations:
  - type: documents
    target: adr:adr-0005
---

# main is the trunk that deploys; master is an unrelated prototype

## Remotes and branches

- `origin` is GitLab (`korczis/u-tygra`), `github` is GitHub (`korczis/u-tygra`); `make push`
  pushes `main` to both.
- `main` is the trunk. Both pipelines deploy only `main`: `.gitlab-ci.yml` job `pages`
  (`only: main`) and `.github/workflows/pages.yml` (`push` to `main`, or manual dispatch).
- `master` exists on both remotes and is each remote's default branch (`origin/HEAD` and
  `github/HEAD` point at it), but it shares no merge base with `main`
  (`git merge-base origin/master main` prints nothing). It is a 2024 prototype: `origin/master`
  has 8 commits (the last, 4a935f5 of 2026-02-05, injected AIAD files), `github/master` has 24,
  ending with a 2025 `static.yml` added and removed. Nothing deploys from it. Do not merge, rebase
  onto or open requests against `master`.
- Feature work happens on branches merged into `main`; `feature/flowbite-pro-ui` (the Flowbite
  Pro migration, adr-0010) is one, pushed to `origin` only.

## State observed on 2026-11-30

Volatile; re-measure with `git fetch --all` and `git log -1 <remote>/main`.

- `origin/main` = 276ed58, `github/main` = 4ebdd48 (one commit behind), local `main` = b853eb3
  (the Majordomus integration, not pushed). The live sites therefore still run the Tailwind Play
  CDN build of March 2026.
- The latest GitHub Actions runs (2026-03-22) show "Deploy to GitHub Pages" succeeding and the
  AIAD Quality Gates workflow failing on every push (see `testing-and-quality-gates`).

## Build on each host (from d0ae9c9)

| host | URL | who can see it | build |
|---|---|---|---|
| GitHub Pages | `https://korczis.github.io/u-tygra` | public: the production | `pages.yml`: quality gates (`aiad-integration.yml`), Zola from `.zola-version`, `sed` rewrites `base_url` and `static/robots.txt`, `revision.txt`, `deploy-pages`, then `verify` (Playwright on production) |
| GitLab Pages | `https://korczis.gitlab.io/u-tygra` | project members only: Pages access control is on (`pages_access_level: private`, observed 2026-11-30; anyone else is redirected to `projects.gitlab.io/auth`) | `.gitlab-ci.yml`: `e2e`, `firebase-rules`, `design-kit`, then `pages` with Zola from `.zola-version` and `revision.txt` |

Because the GitLab site is access-controlled, its `verify` job recognises the redirect and stops
with a notice, and its coverage gate cannot read the served `revision.txt`, so it measures from
`tests/coverage/BASELINE` (stricter, never looser). Making GitLab Pages public is a project
setting (Settings, General, Visibility, Pages), not a file here.

`base_url` in `zola.toml` is the GitLab URL; the `sed` pattern in `pages.yml` matches it
literally (rule `project.dual-pages-deployment`). Firebase Authentication must list both hosts as
authorised domains for the admin sign-in to work on each (README, "Firebase setup").
