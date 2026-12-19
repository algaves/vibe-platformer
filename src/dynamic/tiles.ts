import { createColor } from '@utils/colors';
import RGB from '@/types/color';

export interface TileType {
    readonly color: RGB;
    /**
     * Name of the collision response: `slide` blocks, `cross` lets through,
     * `oneWay` blocks only from above, `touch` stops at contact.
     */
    readonly response: 'slide' | 'cross' | 'oneWay' | 'touch';
    /** Removed on contact and added to the score. */
    readonly collectible?: boolean;
    /** Launches the player upwards when landed on. */
    readonly trampoline?: boolean;
    /** Sends the player back to the spawn point. */
    readonly hazard?: boolean;
    /** Allows sliding down and jumping off its sides. */
    readonly wallSlide?: boolean;
}

/** Every tile id used by a level. `0` is empty space. */
const tileTypes: Record<number, TileType> = {
    1: { color: createColor(98, 205, 252), response: 'slide' },
    2: { color: createColor(101, 217, 230), response: 'slide' },
    3: {
        color: createColor(105, 255, 237),
        response: 'cross',
        collectible: true,
    },
    4: {
        color: createColor(94, 242, 192),
        response: 'slide',
        wallSlide: true,
    },
    5: { color: createColor(184, 134, 78), response: 'oneWay' },
    6: {
        color: createColor(255, 190, 40),
        response: 'slide',
        trampoline: true,
    },
    7: { color: createColor(220, 60, 60), response: 'touch', hazard: true },
};

/** Unknown ids behave as plain solid tiles. */
export function tileType(id: number): TileType {
    return tileTypes[id] || tileTypes[1];
}
