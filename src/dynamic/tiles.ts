import { createColor } from '@utils/colors';
import RGB from '@/types/color';

export interface TileType {
    readonly color: RGB;
    /** Name of the collision response; `slide` blocks, `cross` lets through. */
    readonly response: 'slide' | 'cross';
    /** Removed on contact and added to the score. */
    readonly collectible?: boolean;
    /** Touching it from the side slows the fall and allows jumping. */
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
};

/** Unknown ids behave as plain solid tiles. */
export function tileType(id: number): TileType {
    return tileTypes[id] || tileTypes[1];
}
