# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A demo platformer for [LÖVE](https://love2d.org), written in TypeScript and transpiled to Lua with [TypeScriptToLua](https://typescripttolua.github.io) (TSTL).

## Commands

```sh
yarn install
yarn build                 # delete dist/ and transpile src/ to Lua
yarn watch                 # same, then rebuild on change
yarn love                  # run dist/ (needs the `love` binary on PATH; does not build first)
yarn typecheck     # type check only
yarn format:check  # `yarn format` to fix
yarn lint
```

- TypeScript is pinned to the exact version `typescript-to-lua` requires as a peer dependency; upgrade the two together.
- The existing code already has lint errors (unused parameters, `any`), so compare against that baseline.
- There are no tests or test runner. Verify changes with the type check, `yarn build`, and by playing the game.

## TSTL constraints

`src/` runs as LuaJIT inside LÖVE 11.x (colour components are 0–1), not in Node or a browser: no DOM or Node APIs, and LÖVE is reached through the global `love.*` (typed by `love-typescript-definitions`).

- `noImplicitSelf` is on in `tsconfig.json`, so plain functions take no Lua `self` argument. The returned closures in `utils/utilities.ts` also carry `/** @noSelf **/`.
- The `@/*` and `@utils/*` path aliases are resolved by TSTL into ordinary Lua `require`s.
- `src/conf.ts` becomes `conf.lua`, which LÖVE reads before `main.lua` to configure the window.

## Architecture

**`src/main.ts`** holds the whole game: the `love.load` / `love.update` / `love.draw` callbacks, the `Tile` and `Player` classes, and the level. Movement state (`jumpGravity`, `isGround`, `isJump`, `isSlipling`, `score`) lives in module-level variables, not on `Player`, whose similarly named fields are unused. The camera is a `love.graphics.translate` centred on the player, undone before drawing the HUD.

The level is a flat, row-major 16×16 array of tile ids with 30px tiles. The id picks both colour and behaviour: `0` empty, `3` collectible (passed through, removed and scored on contact), `4` wall-slide when touched from the side, any other id solid.

**`src/collision.ts`** is a small AABB library modelled on Lua's `bump.lua`, and also defines `Vector2` and `Rect`, which the rest of the code builds on.

- `LinearCollision.move(delta, item, filter)` takes a displacement, not a target position. It simulates on a copy of `item` and returns `[newPosition, collisions]`; the caller assigns the position. The player is never added to the system, only tiles are.
- The X axis is resolved first, then Y, each against every item (no spatial partitioning).
- `filter(current, other)` returns a response name: `'slide'` (the default) pushes the rect out, `'cross'` lets it pass, and unknown names do nothing. Add more with `setResponse`.
- `collision.collisionItem` is the side of the moving rect that hit. `main.ts` relies on it to detect ground, ceiling and walls.
- `Rect`'s constructor copies its vectors, but `Rect.assign` and the `position` / `size` setters share references.

`src/controlls.ts` turns keyboard state into a movement vector through `moveController`. Jumping is handled directly in `love.update`; `jumpController` and `PlayerControlls` are empty stubs. `controlls`, `ColisionInformation` and `isOverloadRect` are the spellings used in the code.

## Conventions

Write everything in the repository in English. Follow the commit and pull request rules in `CONTRIBUTING.md`, use the templates in `.github/`, and record user-visible changes in `CHANGELOG.md`. Shared skills live in `.claude/skills/` and subagent roles in `.claude/agents/`. Project decisions are kept in `MEMORY.md`:

@CONTRIBUTING.md
@MEMORY.md
