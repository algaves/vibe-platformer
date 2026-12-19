---
name: edit-level
description: Use when changing the level layout or adding a new tile type.
---

# Edit the level

The level is `demoLevel` in `src/dynamic/level.ts`: `rows` draws it with one character per tile (all rows the same length), and `legend` maps each character to its id by position (`.#=oW-T^I><~H` is ids 0 to 12). `spawn` and `platforms` are in pixels, with 30px tiles. Keep the spawn point in open space; falling below the level respawns the player.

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

To add a tile type:

1. Add its character to `legend` and an entry to `tileTypes` in `src/dynamic/tiles.ts` with its color and collision response (unknown ids behave as solid).
2. For a new effect, add a flag to `TileType` and handle it in the `collisions.forEach` loop of `processEntityFromWorld` (`src/dynamic/update.ts`).
3. Update this table.

Check the result with the `verify-game` skill.
