import { createColor } from '@utils/colors';
import RGB from '@/types/color';

export interface TileType {
    readonly color: RGB;
    /**
     * Name of the collision response: `slide` blocks, `cross` lets through,
     * `oneWay` blocks only from above, `touch` stops at contact.
     */
    readonly response: 'slide' | 'cross' | 'oneWay' | 'touch';
    /** Id used instead when the map tile is flipped horizontally. */
    readonly mirrored?: number;
    /** Removed on contact and added to the score. */
    readonly collectible?: boolean;
    /** Launches the player upwards when landed on. */
    readonly trampoline?: boolean;
    /** Breaks when hit from below. */
    readonly breakable?: boolean;
    /** Sends the player back to the spawn point. */
    readonly hazard?: boolean;
    /** Share of the run speed gap left after 1/60 s of standing on it. */
    readonly damping?: number;
    /** Speed in pixels per second added to whoever stands on it. */
    readonly push?: number;
    /** A passable area that changes how the player moves while inside. */
    readonly zone?: 'water' | 'ladder';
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
    8: { color: createColor(225, 245, 255), response: 'slide', damping: 0.98 },
    9: {
        color: createColor(120, 120, 130),
        response: 'slide',
        push: 120,
        mirrored: 10,
    },
    10: { color: createColor(80, 80, 90), response: 'slide', push: -120 },
    11: { color: createColor(40, 90, 200), response: 'cross', zone: 'water' },
    12: { color: createColor(150, 100, 50), response: 'cross', zone: 'ladder' },
    // Moving platforms; not used in the tile array.
    13: { color: createColor(170, 110, 220), response: 'slide' },
    14: {
        color: createColor(150, 150, 160),
        response: 'slide',
        breakable: true,
    },
};

/** Unknown ids behave as plain solid tiles. */
export function tileType(id: number): TileType {
    return tileTypes[id] || tileTypes[1];
}
