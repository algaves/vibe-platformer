# Love Platformer (demo)

[![Powered by Claude](https://img.shields.io/badge/Powered%20by-Claude-D97757?logo=claude&logoColor=white)](https://claude.com/claude-code)
[![LÖVE 11.x](https://img.shields.io/badge/L%C3%96VE-11.x-EA316E)](https://love2d.org)
[![TypeScript 6.0](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-green)](LICENSE.md)

A small 2D platformer demo for [LÖVE](https://love2d.org), written in TypeScript and transpiled to Lua with [TypeScriptToLua](https://typescripttolua.github.io).

## Features

- Gravity, jumping and wall sliding
- Collectible tiles that increase the score
- A camera that follows the player
- A small AABB collision library inspired by [bump.lua](https://github.com/kikito/bump.lua)

## Requirements

- [Node.js](https://nodejs.org) 20.19, 22.13, or 24 or later
- [Yarn](https://classic.yarnpkg.com) 1.x
- [LÖVE](https://love2d.org) 11.x, with the `love` command on your `PATH`

## Getting started

```sh
git clone https://github.com/algaves/vibe-platformer.git
cd vibe-platformer
yarn install
yarn build
yarn love
```

## Controls

| Action     | Keys                 |
| ---------- | -------------------- |
| Move left  | `Left` / `A`         |
| Move right | `Right` / `D`        |
| Jump       | `Space` / `W` / `Up` |

## Scripts

| Command          | Description                                         |
| ---------------- | --------------------------------------------------- |
| `yarn build`     | Clean `dist/` and transpile `src/`                  |
| `yarn watch`     | Same, then rebuild on every change                  |
| `yarn love`      | Run the last build                                  |
| `yarn clean`     | Remove `dist/`                                      |
| `yarn typecheck` | Type check without building                         |
| `yarn lint`      | Run ESLint (`yarn lint:fix` to autofix)             |
| `yarn format`    | Format with Prettier (`yarn format:check` to check) |

## Project structure

```
src/
  main.ts        LÖVE callbacks, level and rendering
  collision.ts   Vector2, Rect and collision resolution
  conf.ts        LÖVE window configuration
  dynamic/       Player, tiles, input and per-frame update
  types/         Shared tuple types
  utils/         Helpers and shared interfaces
```

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or a pull request. Notable changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE.md)
