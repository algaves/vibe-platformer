import { Vector2 } from '@/collision';
import { PlatformDefinition } from '@/dynamic/platforms';
import { tileType } from '@/dynamic/tiles';
import { Light } from '@/graphics/lighting';
import {
    decodeGid,
    parseColor,
    property,
    Tilemap,
    TiledObject,
} from '@/tilemap/tiled';
import RGB from '@/types/color';
import * as night from '@/levels/night.json';
import * as demo from '@/levels/demo.json';

/** Side of a tile in the world, in pixels, whatever size its art is. */
const TILE_SIZE = 30;

/** An `enemy`, `lever`, `door`, `sign`, `key` or `lock` of the map. */
export interface LevelObject {
    readonly kind: string;
    /** Top left corner and size in pixels; points have no size. */
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    /** Enemy type, door name, or key and lock colour. */
    readonly name?: string;
    /** What a sign says. */
    readonly text?: string;
}

const OBJECT_KINDS = ['enemy', 'lever', 'door', 'sign', 'key', 'lock'];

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
    readonly lights?: Light[];
    readonly objects?: LevelObject[];
    /** Light that reaches everywhere. A level with it is a dark one. */
    readonly ambient?: RGB;
}

/**
 * The `game` layer collides: the `type` property of each tile is an id of
 * `tileTypes`. The `spawn`, `platform` and `light` objects and the `ambient`
 * map property give the rest.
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

        const id = (tilemap.property(gid, 'type') || 1) as number;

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

    const light = (object: TiledObject): Light => {
        const position = point(object.x, object.y);

        return {
            x: position.x,
            y: position.y,
            color: parseColor(property(object, 'color') as string),
            radius: property(object, 'radius') as number,
        };
    };
    const levelObject = (object: TiledObject): LevelObject => {
        const position = point(object.x, object.y);
        const size = point(object.width, object.height);
        const name =
            property(object, 'type') ||
            property(object, 'door') ||
            property(object, 'color');

        return {
            kind: object.name,
            x: position.x,
            y: position.y,
            width: size.x,
            height: size.y,
            name: name as string | undefined,
            text: property(object, 'text') as string | undefined,
        };
    };
    const ambient = property(tilemap.map, 'ambient') as string | undefined;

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
        lights: tilemap.objects
            .filter((object) => object.name == 'light')
            .map((object) => light(object)),
        ambient: ambient ? parseColor(ambient) : undefined,
        objects: tilemap.objects
            .filter((object) => OBJECT_KINDS.includes(object.name))
            .map((object) => levelObject(object)),
    };
}

export const demoMap = new Tilemap(demo);
export const demoLevel: Level = loadLevel(demoMap);

export const nightMap = new Tilemap(night);
export const nightLevel: Level = loadLevel(nightMap);
