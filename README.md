# Love Platformer (demo)

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![LÖVE2D](https://img.shields.io/badge/L%C3%96VE2D-EA316E?logo=lua&logoColor=white)](https://love2d.org)
[![Claude](https://img.shields.io/badge/Claude-D97757?logo=claude&logoColor=white)](https://claude.com/claude-code)
[![License: MIT](https://img.shields.io/badge/License-MIT-green)](LICENSE.md)

A small 2D platformer demo for [LÖVE](https://love2d.org), written in TypeScript and transpiled to Lua with [TypeScriptToLua](https://typescripttolua.github.io).

## Features

- Frame-rate independent running and jumping, wall slides and wall jumps
- One-way platforms, trampolines, spikes, ice, conveyors, water, ladders and moving platforms
- Collectible coins that increase the score
- Running, and blocks that break when hit from below
- A night level lit with normal maps
- Enemies, a sword and throwable balls; levers, doors, signs, keys and locks
- Maps made in [Tiled](https://www.mapeditor.org), spritesheets and animations
- A camera that follows the player
- A small AABB collision library inspired by [bump.lua](https://github.com/kikito/bump.lua)

## Requirements

- [Node.js](https://nodejs.org) 20.19, 22.13, or 24 or later
- [Yarn](https://classic.yarnpkg.com) 1.x
- [LÖVE](https://love2d.org) 11.x, with the `love` command on your `PATH`
- [LuaJIT](https://luajit.org), only to run the tests

## Getting started

```sh
git clone https://github.com/algaves/vibe-platformer.git
cd vibe-platformer
yarn install
yarn build
yarn love
```

## Controls

| Action     | Keys                                | Gamepad                       |
| ---------- | ----------------------------------- | ----------------------------- |
| Move left  | `Left` / `A`                        | Left stick or D-pad left      |
| Move right | `Right` / `D`                       | Left stick or D-pad right     |
| Jump       | `Space` / `W` / `Up`                | `A`                           |
| Drop down  | `Down` / `S`                        | Stick or D-pad down           |
| Climb      | `Up` / `W`, `Down` / `S` on ladders | Stick or D-pad up and down    |
| Swim up    | Hold jump in water                  | Hold `A` in water             |
| Sword      | `J`                                 | `B`                           |
| Ball       | `K`                                 | `RB`                          |
| Use        | `E`                                 | `Y`                           |
| Run        | `Shift` / `Z`                       | `X`                           |
| Day/night  | `N`                                 | `Start`                         |
| Lighting   | `L` (night level)                   | `LB`                          |
| Fullscreen | `F11` / `F`                         | `Back`                        |

The window can be resized; the game scales with it.

On the brick walls, hold towards the wall to slide and press jump again to kick off.

## Editing the level

Open `src/levels/demo.json` in [Tiled](https://www.mapeditor.org), save it as JSON and run `yarn build`. The `game` layer collides and `scenery` is only drawn; `.claude/skills/edit-level/SKILL.md` lists the tile types and objects.

## Normal maps

The `*-normal.png` files in `assets/` are generated from the spritesheets by `python3 scripts/normal_maps.py` (needs [Pillow](https://python-pillow.org)). Run it again if a spritesheet changes.

## Scripts

| Command          | Description                                         |
| ---------------- | --------------------------------------------------- |
| `yarn build`     | Clean `dist/` and transpile `src/`                  |
| `yarn watch`     | Same, then rebuild on every change                  |
| `yarn love`      | Run the last build                                  |
| `yarn assets`    | Copy `assets/` into `dist/`                         |
| `yarn clean`     | Remove `dist/`                                      |
| `yarn test`      | Build and run the headless tests                    |
| `yarn bench`     | Build and time collision resolution                 |
| `yarn typecheck` | Type check without building                         |
| `yarn lint`      | Run ESLint (`yarn lint:fix` to autofix)             |
| `yarn format`    | Format with Prettier (`yarn format:check` to check) |

## Project structure

```
src/
  main.ts        LÖVE callbacks, level and rendering
  collision.ts   Vector2, Rect and collision resolution
  broadphase/    Grid and quadtree collision systems
  graphics/      Spritesheets and animator
  tilemap/       Tiled maps: loading and drawing helpers
  levels/        Maps exported from Tiled
  conf.ts        LÖVE window configuration
  dynamic/       Player, level, tile types, input, update and drawing
  types/         Shared tuple types
  utils/         Helpers and shared interfaces
assets/          Spritesheets, copied into dist/ by the build
test/            Headless Lua tests and benchmark
```

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or a pull request. Notable changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE.md)

The graphics in `assets/` are from the [New Platformer Pack](https://kenney.nl/assets/new-platformer-pack) 1.1 by [Kenney](https://kenney.nl), released under [CC0](assets/License.txt). The sword is from Kenney's [Platformer Art Requests](https://kenney.nl/assets/platformer-art-requests) ([CC0](assets/License-sword.txt)), with an outline added.
