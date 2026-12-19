import { Vector2 } from '@/collision';
import { PlatformDefinition } from '@/dynamic/platforms';

export interface Level {
    /** Size in tiles. */
    readonly width: number;
    readonly height: number;
    /** Side of a tile in pixels. */
    readonly tileSize: number;
    /** Where the player starts and respawns, in pixels. */
    readonly spawn: Vector2;
    /** Row-major tile ids, `width * height` long. */
    readonly tiles: number[];
    readonly platforms: PlatformDefinition[];
}

export const demoLevel: Level = {
    width: 16,
    height: 16,
    tileSize: 30,
    spawn: new Vector2(400, 0),
    tiles: [
        4, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 4, 3, 0, 4, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 1, 4, 0, 0, 4, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 1,
        4, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 4, 0, 0, 4, 0, 0, 2, 2,
        2, 0, 0, 0, 1, 1, 1, 1, 4, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1,
        4, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 4, 0, 3, 4, 0, 0, 0, 0,
        0, 0, 2, 2, 2, 0, 0, 1, 4, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1,
        4, 0, 0, 4, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 1, 4, 0, 0, 4, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 1, 4, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 1,
        4, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 4, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1,
        1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ],
    platforms: [],
};
