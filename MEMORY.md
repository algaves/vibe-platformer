# Project memory

Decisions and context that the code and git history do not explain. Add an entry when something is decided; remove it when it stops being true. Commands and architecture belong in `CLAUDE.md`.

## Decisions

- **2026-12-19:** All repository content is written in English.
- **2026-12-19:** Commits and pull request titles follow Conventional Commits (see `CONTRIBUTING.md`).
- **2026-12-19:** Commits and pull requests must not include Claude session links (`.claude/settings.json`).
- **2026-12-19:** Project skills and subagent roles live in `.claude/` and are versioned with the code.
- **2026-12-19:** Subagents run on Haiku; `advisor` runs on Sonnet and coordinates the coders. `gameplay-developer` uses ponytail at the ultra level.
- **2026-12-19:** The ponytail skills are copied from `dietrichgebert/ponytail` at commit `c018488` (MIT), with `model: haiku` added.
- **2026-12-19:** TypeScript stays on the exact version that `typescript-to-lua` requires (6.0.2 for 1.37.5), even when a newer one exists.
- **2026-12-19:** Branches are named by category (`development/`, `fixing/`, `refactoring/`, `documentation/`, `maintenance/`, `release/`); commits keep the Conventional Commits types.
- **2026-12-19:** Pull request descriptions carry no "Generated with Claude Code" footer (`attribution.pr` is empty). Commits keep the `Co-Authored-By` trailer.
- **2026-12-19:** The game uses `GridCollision`. In `yarn bench` it stays near 130 µs per move from 1024 to 4096 tiles, against 240–300 for the quadtree and 1700–8300 for the linear system. Use the quadtree only for items of very uneven sizes.
- **2026-12-20:** The Kenney pack is gone. Tiles and backgrounds are our own lab art from `scripts/lab_art.py` (clean white and grey panels; a general mood reference only, no logos or recognizable elements from other games). The character is "Platformer Animations" by Clint Bellanger (CC-BY 3.0, credit in the README), built by `scripts/character_art.py` from `assets/source/`.
- **2026-12-19:** Levels are Tiled maps exported as JSON and imported at build time, so no JSON decoder is needed.
- **2026-12-19:** The world keeps 30px tiles and a 24×48 player; art is scaled when drawn, so physics does not depend on the art size.

## Context

- `origin` is `algaves/vibe-platformer`; `upstream` is `SealtielFreak/love-platformer`. Open pull requests against `origin` unless a change is meant for upstream.

## Known issues

- ESLint reports errors in the existing code.
- Automated tests only cover code that runs without LÖVE (`test/`, run with `luajit`).
