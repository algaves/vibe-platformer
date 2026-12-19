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

/** One character per tile; each stands for an id of `tileTypes`. */
const legend = '.#=oW-T^I><~H';

const rows = [
    '#......................................#',
    '#W..W..................................#',
    '#Wo.W..................................#',
    '#W..W..................................#',
    '#W..W.............o.......H............#',
    '#W..W.....................H.o........o.#',
    '#W..W.....................H===.........#',
    '#W..W.......o.............H............#',
    '#W.oW.....----............H............#',
    '#W..W.....................H............#',
    '#W..W..................o..H............#',
    '#W..W.................===.H............#',
    '#W......----..............H...#~~~~~#..#',
    '#W........................H...#~~~~~#..#',
    '#Wo.......................H...#~~~~~#..#',
    '#W........................H...#~~o~~#..#',
    '#########IIII>>>#^^##T###############<<#',
    '########################################',
];

export const demoLevel: Level = {
    width: rows[0].length,
    height: rows.length,
    tileSize: 30,
    spawn: new Vector2(213, 432),
    tiles: rows
        .join('')
        .split('')
        .map((char) => legend.indexOf(char)),
    platforms: [
        // Across the top, towards the ladder ledge.
        {
            from: new Vector2(690, 180),
            to: new Vector2(450, 180),
            size: new Vector2(90, 30),
            speed: 60,
        },
        // Lift on the far right.
        {
            from: new Vector2(1110, 450),
            to: new Vector2(1110, 210),
            size: new Vector2(60, 30),
            speed: 60,
        },
    ],
};
