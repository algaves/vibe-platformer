---
name: edit-level
description: Use when changing the level layout or adding a new tile type.
---

# Edit the level

The level is `src/levels/demo.json`, a [Tiled](https://www.mapeditor.org) map exported as JSON and loaded by `src/dynamic/level.ts`. Edit it in Tiled, save as JSON and rebuild.

- The `scenery` tile layer is drawn behind it and never collides. Tile animations made in Tiled play in the game. The `background` map property names a frame of the backgrounds sheet.
- The `game` tile layer collides. The `type` custom property (int) of a tileset tile is one of the ids below; a tile without it is solid.
- Flipping a right conveyor horizontally (`X`) makes it push left.
- The object layer has a `spawn` point (top left corner of the player) and `platform` rectangles with `speed` (world pixels per second), `toX` and `toY` (map pixels).
- The map uses 64px tiles; the world uses 30px, and `level.ts` converts.
- `src/levels/night.json` is the dark level: the `ambient` map property (colour) makes it dark, and `light` point objects take `color` and `radius` (world pixels). At most 8 lights act at once, the player lamp included.
- Objects, by name: `enemy` (property `type`: `slime`, `snail` or `fly`), `sign` (`text`), `lever` and `door` (`door`, a shared name), `key` and `lock` (`color`: `red`, `blue`, `green` or `yellow`). Points and rectangles start at the top left corner of their cell; doors and locks are rectangles.
- Keep one embedded tileset and uncompressed (CSV) layers. Keep the spawn point in open space; falling below the level respawns the player.

| Id       | Behavior                                                |
| -------- | ------------------------------------------------------- |
| `0`      | Empty                                                   |
| `1` `2`  | Solid                                                   |
| `3`      | Collectible: passed through, removed and scored         |
| `4`      | Wall slide and wall jump from the side, solid otherwise |
| `5`      | One-way platform: solid from above, down drops through  |
| `6`      | Trampoline: launches the player when landed on          |
| `7`      | Spikes: respawn at the spawn point                      |
| `8`      | Ice: slow to start and stop                             |
| `9` `10` | Conveyor: pushes right / left                           |
| `11`     | Water: slow fall, hold jump to swim                     |
| `12`     | Ladder: up and down to climb, `Space` to jump off       |
| `14`     | Block: breaks when hit from below (`13` is platforms)   |

To add a tile type:

1. Add an entry to `tileTypes` in `src/dynamic/tiles.ts` with its color and collision response (unknown ids behave as solid), and set that id as the `type` property of its tile in the tileset.
2. For a new effect, add a flag to `TileType` and handle it in the `collisions.forEach` loop of `processEntityFromWorld` (`src/dynamic/update.ts`).
3. Update this table.

Check the result with the `verify-game` skill.
