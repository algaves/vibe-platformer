import { Vector2 } from '@/collision';
import { PlatformDefinition } from '@/dynamic/platforms';
import { tileType } from '@/dynamic/tiles';
import { decodeGid, property, Tilemap, TiledObject } from '@/tilemap/tiled';
import * as demo from '@/levels/demo.json';

/** Side of a tile in the world, in pixels, whatever size its art is. */
const TILE_SIZE = 30;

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
    /** Raw map gid of each cell, to draw it. */
    readonly art?: number[];
    readonly platforms: PlatformDefinition[];
}

/**
 * The `game` layer collides: the `type` property of each tile is an id of
 * `tileTypes`. The `spawn` and `platform` objects give the rest.
 */
export function loadLevel(tilemap: Tilemap): Level {
    const { width, height, tilewidth } = tilemap.map;
    const scale = TILE_SIZE / tilewidth;
    const point = (x: number, y: number) => new Vector2(x * scale, y * scale);
    const art = tilemap.data('game');

    const tiles = art.map((raw) => {
        const { gid, flipX } = decodeGid(raw);

        if (gid == 0) {
            return 0;
        }

        const entry = tilemap.tile(gid);
        const id = ((entry && property(entry, 'type')) || 1) as number;

        return (flipX && tileType(id).mirrored) || id;
    });

    const platform = (object: TiledObject): PlatformDefinition => ({
        from: point(object.x, object.y),
        to: point(
            property(object, 'toX') as number,
            property(object, 'toY') as number
        ),
        size: point(object.width, object.height),
        speed: property(object, 'speed') as number,
    });

    const spawn = tilemap.objects.find((object) => object.name == 'spawn');

    if (typeof spawn == 'undefined') {
        throw new Error('The map has no spawn object');
    }

    return {
        width,
        height,
        tileSize: TILE_SIZE,
        spawn: point(spawn.x, spawn.y),
        tiles,
        art,
        platforms: tilemap.objects
            .filter((object) => object.name == 'platform')
            .map((object) => platform(object)),
    };
}

export const demoMap = new Tilemap(demo);
export const demoLevel: Level = loadLevel(demoMap);
