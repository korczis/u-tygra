---
id: project.dual-pages-deployment
version: 1
kind: rule
title: base_url targets GitLab Pages and pages.yml rewrites it for GitHub Pages
description: zola.toml base_url is the GitLab Pages URL; the GitHub workflow rewrites it with sed, so a change to the URL format changes the sed pattern in the same commit.
statement: Keep base_url in zola.toml on https://korczis.gitlab.io/u-tygra and change the sed rewrite in .github/workflows/pages.yml in the same change whenever that URL changes.
status: active
class: blocking
depends_on: []
tags: [delivery, zola, pages]
---

# Rationale

Two pipelines deploy the same commit: GitLab Pages (`.gitlab-ci.yml`, `base_url` as-is) and
GitHub Pages (`.github/workflows/pages.yml`, `sed` rewrite to `https://korczis.github.io/u-tygra`
in `zola.toml` and `static/robots.txt`). A URL change that misses the sed pattern ships a GitHub
site whose links point at GitLab.

# Required behaviour

- `base_url` in `zola.toml` is the GitLab Pages URL.
- The `sed` patterns in `pages.yml` match it literally; both change together.
- `aiad-integration.yml` runs quality gates and never deploys.

# Failure behaviour

A GitHub Pages build whose output still contains `korczis.gitlab.io` is a broken deployment.

# Verification

```sh
grep -q 'base_url = "https://korczis.gitlab.io/u-tygra"' zola.toml
grep -q 'korczis.gitlab.io/u-tygra' .github/workflows/pages.yml
```
