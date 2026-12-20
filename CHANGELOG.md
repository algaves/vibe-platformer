# Changelog

Notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The project has no tagged releases yet, so past entries are grouped by date.

## [Unreleased]

### Added

- Grid (`GridCollision`, used by the game) and quadtree (`QuadTreeCollision`) broadphases for the collision library.
- Walls: slide only while pushing into them, and press jump again to kick off.
- Trampolines and spikes, with `bounce` and `touch` responses.
- One-way platforms (`oneWay` response).
- Ice and conveyor tiles.
- Water and ladders. On a ladder, `up` climbs and only `Space` jumps.
- Moving platforms that carry and push the player.
- A larger demo level that uses every tile type; the HUD counts coins.
- Graphics from the Kenney New Platformer Pack (CC0), copied into `dist/` by the build.
- Levels are Tiled maps exported as JSON (`src/levels/`).
- Tiles, coins and moving platforms are drawn with the pack art.
- Animated coins, water and springs.
- The player is an animated character.
- 2D lighting with normal maps, and a night level to show it (`N`; `L` toggles the lighting).
- Running (`Shift` / `Z`, gamepad `X`) with its own animation.
- Breakable blocks: hit them from below.
- Gamepad support.
- Own lab tileset and backgrounds (white and grey panels), drawn by `scripts/lab_art.py`.
- A resizable window that scales the game, and fullscreen (`F11`, `F` or gamepad `Back`).
- A redesigned demo level with terrain edges, scenery and a background.
- A `code-style` skill describing how the code is written and organized.
- Headless tests (`yarn test`) and a benchmark (`yarn bench`) for the collision library.
- `CLAUDE.md`, `MEMORY.md`, `CONTRIBUTING.md` and this changelog.
- Pull request and issue templates.
- Shared Claude Code settings that keep session links out of commits and pull requests.
- Project skills and subagent roles in `.claude/`.
- `lint`, `format` and `typecheck` scripts, and `eslint-config-prettier`.
- A Sonnet `advisor` agent that coordinates Haiku coding subagents, and the `ponytail`, `ponytail-review` and `ponytail-debt` skills.

### Changed

- Expanded the README.
- Movement, jumping and wall sliding no longer depend on the frame rate, the fall speed is capped, and the HUD shows the velocity in pixels per second.
- Tile types and the level are defined in `dynamic/tiles.ts` and `dynamic/level.ts`; falling below the level now respawns the player at the spawn point.
- Split the game code into `dynamic/`, `types/` and `utils/` modules, with horizontal inertia for the player.
- Updated the dependencies, including TypeScript 6.0.2, TypeScriptToLua 1.37.5 and ESLint 10.
- Migrated the ESLint configuration to `eslint.config.mjs`.
- Ignore local Claude Code, editor and operating system files.
- The player is the character from Platformer Animations by Clint Bellanger (CC-BY 3.0), with walk, run, jump, fall and climb animations.

### Removed

- The Kenney New Platformer Pack; all its art has been replaced.

## 2026-12-19

### Changed

- Updated the license, now in `LICENSE.md`.

### Removed

- The old `LICENSE` file.

## 2025-07-25

### Added

- ESLint, Prettier and rimraf tooling, and TypeScript path aliases.

### Changed

- Updated packages, `.gitignore` and the README.
- Formatted the source files.

## 2022-01-26

### Added

- Initial version.
