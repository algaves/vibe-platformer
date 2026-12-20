/** Reads maps exported from Tiled (https://mapeditor.org) as JSON. */

export interface TiledProperty {
    readonly name: string;
    readonly value: unknown;
}

export interface TiledObject {
    readonly name: string;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly properties?: TiledProperty[];
}

export interface TiledLayer {
    readonly type: string;
    readonly name: string;
    readonly data?: number[] | string;
    readonly objects?: TiledObject[];
    readonly visible?: boolean;
}

export interface TiledFrame {
    readonly tileid: number;
    /** Milliseconds. */
    readonly duration: number;
}

export interface TiledTile {
    readonly id: number;
    readonly properties?: TiledProperty[];
    readonly animation?: TiledFrame[];
}

export interface TiledTileset {
    readonly firstgid: number;
    readonly source?: string;
    readonly tilewidth?: number;
    readonly tileheight?: number;
    readonly columns?: number;
    readonly spacing?: number;
    readonly margin?: number;
    readonly tiles?: TiledTile[];
}

export interface TiledMap {
    readonly orientation: string;
    readonly infinite?: boolean;
    readonly width: number;
    readonly height: number;
    readonly tilewidth: number;
    readonly tileheight: number;
    readonly layers: TiledLayer[];
    readonly tilesets: TiledTileset[];
    readonly properties?: TiledProperty[];
}

/** One cell of a tile layer. `gid` is 0 when the cell is empty. */
export interface Cell {
    readonly gid: number;
    readonly flipX: boolean;
    readonly flipY: boolean;
}

/** The high bits of a stored gid are flip and rotation flags. */
export function decodeGid(raw: number): Cell {
    return {
        gid: raw % 0x10000000,
        flipX: Math.floor(raw / 0x80000000) % 2 == 1,
        flipY: Math.floor(raw / 0x40000000) % 2 == 1,
    };
}

export function property(
    item: { readonly properties?: TiledProperty[] },
    name: string
): unknown {
    return item.properties?.find((entry) => entry.name == name)?.value;
}

/** A colour property, `#AARRGGBB` or `#RRGGBB`, without its alpha. */
export function parseColor(value: string): [number, number, number] {
    const hex = value.slice(-6);
    const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16) / 255;

    return [channel(0), channel(2), channel(4)];
}

/** An orthogonal, finite map with one embedded tileset. */
export class Tilemap {
    public readonly tileset: TiledTileset;

    constructor(public readonly map: TiledMap) {
        if (map.orientation != 'orthogonal' || map.infinite) {
            throw new Error('Only finite orthogonal maps are supported');
        }

        if (map.tilesets.length != 1 || map.tilesets[0].source != undefined) {
            throw new Error('The map needs exactly one embedded tileset');
        }

        for (const layer of map.layers) {
            if (layer.type == 'group') {
                throw new Error(
                    'Group layers are not supported: ' + layer.name
                );
            }

            if (typeof layer.data == 'string') {
                throw new Error(
                    'Export tile layers as uncompressed arrays: ' + layer.name
                );
            }
        }

        this.tileset = map.tilesets[0];
    }

    get tileLayers(): TiledLayer[] {
        return this.map.layers.filter((layer) => layer.type == 'tilelayer');
    }

    /** Raw gids of a tile layer, row by row, flip flags included. */
    data(name: string): number[] {
        const layer = this.tileLayers.find((item) => item.name == name);

        if (typeof layer == 'undefined') {
            throw new Error('The map has no tile layer named ' + name);
        }

        return layer.data as number[];
    }

    /** Objects of every object layer. */
    get objects(): TiledObject[] {
        let objects: TiledObject[] = [];

        this.map.layers.forEach((layer) => {
            objects = objects.concat(layer.objects || []);
        });

        return objects;
    }

    /** Custom property of the tile of a gid. */
    property(gid: number, name: string): unknown {
        const entry = this.tile(gid);

        return entry && property(entry, name);
    }

    /** Tileset entry of a gid, if it has properties or an animation. */
    tile(gid: number): TiledTile | undefined {
        const id = gid - this.tileset.firstgid;

        return this.tileset.tiles?.find((item) => item.id == id);
    }
}
