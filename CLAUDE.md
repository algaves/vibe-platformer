# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A demo platformer for [LÖVE](https://love2d.org), written in TypeScript and transpiled to Lua with [TypeScriptToLua](https://typescripttolua.github.io) (TSTL).

## Commands

```sh
yarn install
yarn build                 # delete dist/, transpile src/ to Lua and copy assets/
yarn watch                 # same, then rebuild on change
yarn assets                # copy assets/ into dist/ (build and watch already do)
yarn love                  # run dist/ (needs the `love` binary on PATH; does not build first)
yarn typecheck     # type check only
yarn format:check  # `yarn format` to fix
yarn lint
yarn test                  # build, then run the test/*.lua files with luajit
yarn bench                 # build, then time LinearCollision.move
```

- TypeScript is pinned to the exact version `typescript-to-lua` requires as a peer dependency; upgrade the two together.
- The existing code already has lint errors (unused parameters, `any`), so compare against that baseline.
- Tests are plain Lua in `test/`, run by `luajit` against the built `dist/`; they cover what runs without LÖVE. Verify the rest by playing the game.

## TSTL constraints

`src/` runs as LuaJIT inside LÖVE 11.x (colour components are 0–1), not in Node or a browser: no DOM or Node APIs, and LÖVE is reached through the global `love.*` (typed by `love-typescript-definitions`).

- `noImplicitSelf` is on in `tsconfig.json`, so plain functions take no Lua `self` argument. The returned closures in `utils/utilities.ts` also carry `/** @noSelf **/`.
- The `@/*` and `@utils/*` path aliases are resolved by TSTL into ordinary Lua `require`s.
- A `.json` file under `src/` can be imported (`import * as map from '@/levels/demo.json'`) and becomes a Lua table.
- `src/conf.ts` becomes `conf.lua`, which LÖVE reads before `main.lua` to configure the window.

## Architecture

**`src/main.ts`** wires the game together: the `love.load` / `love.update` / `love.draw` callbacks and input events. The camera is a `love.graphics.translate` centred on the player, undone before drawing the HUD; both are scaled to the window by `utils/viewport.ts`.

**`src/dynamic/`** holds the game objects and their per-frame logic. `entities/DynamicEntity.ts` is the player, which owns its movement state and score; `tile.ts` is `Tile`; `tiles.ts` is the registry of tile types; `level.ts` builds the level from its map; `scene.ts` draws the background and tiles; `player.ts` chooses and draws the player animation; `platforms.ts` moves platforms, before the player each frame. `update.ts` reads the keyboard and gamepads (`readInputControl`) and does movement, gravity, collisions, collectibles, wall sliding and jumping (`processEntityFromWorld`). `scratch` is the down key.

Physics constants are at the top of `update.ts`, in pixels and seconds; `entity.velocity` persists between frames. Keep movement independent of the frame rate (`test/physics.lua` checks it): `dt` is capped at 1/30 s, and the maximum fall speed keeps one step shorter than a tile.

A `Level` has its size, tile size, spawn point, moving platforms and a flat, row-major array of tile ids; falling below it respawns the player. `loadLevel` reads them from a Tiled map: the `type` property of the tiles in the `game` layer, and the `spawn` and `platform` objects. Art is 64px and the world 30px per tile. `tileType(id)` gives colour, collision response and effect (`collectible`, `wallSlide`); `0` is empty and unknown ids are solid.

**Lighting.** `graphics/lighting.ts` is a shader for up to 8 point lights with a normal map per spritesheet. A level with an `ambient` colour is dark (`levels/night.json`); its `light` objects and a lamp on the player light it. The normal maps come from `scripts/normal_maps.py` and are committed.

**`src/tilemap/`** (Tiled maps) and **`src/graphics/`** (spritesheets, animator) are generic: they know nothing about the game, and their parsing and timing run without LÖVE.

**Combat and interaction.** `dynamic/world.ts` holds the level being played and updates it: the player, then weapons (`weapons.ts`), enemies (`enemies.ts`, types as data) and levers, doors, signs, keys and locks (`interaction.ts`, closed doors and locks are solid tiles in the collision system). `actors.ts` draws them; `main.ts` only wires. They are placed with map objects.

**`src/collision.ts`** is a small AABB library modelled on Lua's `bump.lua`, and also defines `Vector2` and `Rect`, which the rest of the code builds on.

- `LinearCollision.move(delta, item, filter)` takes a displacement, not a target position. It simulates on a copy of `item` and returns `[newPosition, collisions]`; the caller assigns the position. The player is never added to the system, only tiles are.
- The X axis is resolved first, then Y, each against the items returned by `query`: all of them in `LinearCollision`, the nearby ones in `GridCollision` (`src/broadphase/grid.ts`, used by the game) and `QuadTreeCollision` (`quadtree.ts`). Call `update(item)` after moving an item.
- `filter(current, other)` returns a response name: `'slide'` (the default) pushes the rect out, `'cross'` lets it pass, `'oneWay'` blocks only from above, `'bounce'` reflects the rest of the move, `'touch'` stops at contact, and unknown names do nothing. Add more with `setResponse`.
- `collision.collisionItem` is the side of the moving rect that hit. `dynamic/update.ts` relies on it to detect ground, ceiling and walls.
- `Rect`'s constructor copies its vectors, but `Rect.assign` and the `position` / `size` setters share references.

`ColisionInformation` and `isOverloadRect` are the spellings used in the code.

## Conventions

Write everything in the repository in English. Follow the commit and pull request rules in `CONTRIBUTING.md`, use the templates in `.github/`, and record user-visible changes in `CHANGELOG.md`. Shared skills live in `.claude/skills/` and subagent roles in `.claude/agents/`. Project decisions are kept in `MEMORY.md`:

@CONTRIBUTING.md
@MEMORY.md
