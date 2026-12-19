---
name: github-conventions
description: Use when creating a branch, commit, pull request or issue in this repository.
---

# GitHub conventions

`CONTRIBUTING.md` is the source of truth. Read it, then:

1. **Branch:** `<category>/<short-description>`, created from `main`. Categories: `development`, `fixing`, `refactoring`, `documentation`, `maintenance`, `release`. Never commit directly to `main`.
2. **Commit:** Conventional Commits, in English, one logical change per commit.
3. **Changelog:** add user-visible changes under `Unreleased` in `CHANGELOG.md`.
4. **Pull request:** fill in `.github/PULL_REQUEST_TEMPLATE.md`; the title uses the commit format. Target `origin` (`algaves/vibe-platformer`), so pass `--repo algaves/vibe-platformer` to `gh`, because an `upstream` remote also exists.
5. **Issue:** follow the fields of the matching form in `.github/ISSUE_TEMPLATE/`.

Do not include Claude session links, and do not end pull request descriptions with a "Generated with Claude Code" footer. Tick a checklist item only if you actually did it.
