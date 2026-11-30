---
schema: adr/v1
id: adr-0014
kind: adr
title: Majordomus supervises the repository through the .ai/ layer, wired into the existing git hooks
status: proposed
date: 2026-11-30
tags:
  - governance
related:
  - file:.githooks/pre-commit
  - file:.githooks/pre-push
  - file:AGENTS.md
  - file:.ai/repo/policy.yaml
provenance:
  origin: extracted
  derived_from:
    - commit:a0ae51dd06f64ea9cf0026656c894443d49bd73a
    - commit:4a6b060468daaeec79f6f87bb8a9787e39176f89
    - commit:176c661a9e200491e0e86d7961e48ef41d6e0069
    - commit:b853eb3022adc97d36a78034531217d8f163ad18
    - file:.githooks/pre-push
---

# 14. Majordomus supervises the repository through the .ai/ layer, wired into the existing git hooks

## Context

AI-assisted work here started under the AIAD framework: `.aiad/` with agents, commands, seven
doctrines and quality gates (a0ae51d, 4a6b060, 176c661), plus Claude-specific instructions in
`.claude/CLAUDE.md`. Its conventions reached only Claude, and its doctrines were enforced only
where the pre-commit hook implemented them. On 2026-11-30 b853eb3 integrated Majordomus 1.4.0.

## Decision

- The provider-neutral `.ai/` layer is the normative context for every worker; `AGENTS.md`,
  `GEMINI.md` and a generated region of `.claude/CLAUDE.md` are projections of
  `.ai/repo/policy.yaml`, and `CLAUDE.md` stays a symlink to `.claude/CLAUDE.md`.
- The conventions marked ENFORCED in `.claude/CLAUDE.md` are project rules under
  `.ai/repo/rules/project/`: mobile-first-responsive, shared-navbar-footer,
  czech-utf8-diacritics, beer-data-contract and dual-pages-deployment.
- `majordomus doctor` runs from the pre-commit hook and `majordomus finish --check` from the
  pre-push hook, alongside the existing AIAD phases.
- `.aiad/` stays in the tree; b853eb3 removes none of it. Its `test-links` command is still run
  by the Makefile and the CI, and the pre-commit hook still enforces its doctrine phases.

## Alternatives rejected

None is recorded.

## Consequences

- A push is refused while a supervised task is open and unfinished.
- Two governance vocabularies coexist (AIAD doctrines, Majordomus rules); where they overlap, the
  project rule is what every worker receives.
