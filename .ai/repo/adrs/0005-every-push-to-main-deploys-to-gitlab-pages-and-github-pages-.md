---
schema: adr/v1
id: adr-0005
kind: adr
title: Every push to main deploys to GitLab Pages and GitHub Pages; base_url targets GitLab and the GitHub build rewrites it
status: proposed
date: 2026-11-30
tags:
  - delivery
  - ci
related:
  - rule:project.dual-pages-deployment
  - file:.github/workflows/pages.yml
  - file:.gitlab-ci.yml
  - file:.github/workflows/aiad-integration.yml
provenance:
  origin: extracted
  derived_from:
    - commit:de0d4b33995947fc4deaa593cd1ea3901986189c
    - commit:7c2cd6c9442deae452288293a1104080f676ccd6
    - commit:6763364dfef62faa36f71813a530e1cc63b3699c
    - commit:cc80a1cefd4c44a03aa8a9895f1d677ebde05836
    - commit:2788d6fbb5b87cd661cf5d42fd94413c650ac599
    - commit:30103480e18bf7852da471c2735a87e8146e29da
    - file:.github/workflows/pages.yml
---

# 5. Every push to main deploys to GitLab Pages and GitHub Pages; base_url targets GitLab and the GitHub build rewrites it

## Context

The project has two remotes, `origin` on GitLab and `github` on GitHub. On 2026-01-28 GitLab
Pages was configured first (de0d4b3, 9650f5b), then GitHub Pages was added with "dynamic base URL
update" in the workflow (7c2cd6c). A separate AIAD pipeline briefly deployed too; it was disabled
(cc80a1c) and then stripped to a quality-only gate because its deploy job needed
`contents: write` and had been left as dead code (2788d6f).

## Decision

- `main` is the deploying branch on both hosts: `.gitlab-ci.yml` (`only: main`) and
  `.github/workflows/pages.yml` (`on.push.branches: [main]`).
- `base_url` in `zola.toml` is the GitLab Pages URL. `pages.yml` rewrites it, and the host in
  `static/robots.txt`, with `sed` before `zola check` and `zola build` (3010348 added the
  robots.txt rewrite).
- Both pipelines pin Zola 0.22.1 and deploy the built `public/` directory; nothing else.
- `.github/workflows/aiad-integration.yml` checks quality and never deploys.

## Alternatives rejected

- Deploying from the AIAD pipeline: removed in cc80a1c and 2788d6f (permission error, duplicate
  deployments).

## Consequences

- The `sed` pattern in `pages.yml` matches the literal GitLab URL: a change to `base_url` that
  does not update the pattern silently ships GitLab URLs on GitHub Pages.
- The two hosts can serve different commits: a push reaches each remote separately
  (`make push` pushes to both).
- The default branch on both remotes is `master`, an unrelated 2024 history with no merge base
  with `main`; it deploys nothing (see the curated note `deployment-topology`).
- Firestore rules are not deployed by either pipeline (adr-0004).
