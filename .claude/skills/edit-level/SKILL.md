---
name: edit-level
description: Use when changing the level layout or adding a new tile type.
---

# Edit the level

The level is `levelMap` in `src/main.ts`: a flat, row-major array for a 16×16 grid, so the index is `y * 16 + x`. It must keep exactly 256 entries. Tiles are 30px.

| Id        | Behavior                                                  |
| --------- | --------------------------------------------------------- |
| `0`       | Empty                                                     |
| `3`       | Collectible: passed through, removed and scored           |
| `4`       | Wall slide when touched from the side, solid otherwise    |
| `1` `2` `5` | Solid                                                   |

To add a tile type:

1. Pick an unused id and set `colors[id]` in `love.load`; a tile without a color entry breaks drawing.
2. For non-solid behavior, return a response name from the filter passed to `worldCollisionSystem.move` in `processEntityFromWorld` (`src/dynamic/update.ts`).
3. Handle the effect in the `collisions.forEach` loop of the same function.
4. Update this table.

The player spawns at the horizontal center, at `y = 0`, so keep that column open at the top. Check the result with the `verify-game` skill.
