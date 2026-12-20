import { Frame, gridFrame } from '@/graphics/spritesheet';
import { Cell, Tilemap } from '@/tilemap/tiled';

/** Where the art of a gid is in the tileset image. */
export function tileFrame(tilemap: Tilemap, gid: number): Frame {
    const { firstgid, columns, spacing, margin } = tilemap.tileset;
    const { tilewidth, tileheight } = tilemap.map;

    return gridFrame(
        gid - firstgid,
        columns as number,
        tilewidth,
        tileheight,
        spacing,
        margin
    );
}

/**
 * Arguments of `love.graphics.draw` or `SpriteBatch.add` that fit a quad of
 * `width` x `height` into a square of side `size`, honouring the flips.
 */
export function cellTransform(
    cell: Cell,
    x: number,
    y: number,
    size: number,
    width: number,
    height: number
): [number, number, number, number, number, number, number] {
    return [
        x + size / 2,
        y + size / 2,
        0,
        ((cell.flipX ? -1 : 1) * size) / width,
        ((cell.flipY ? -1 : 1) * size) / height,
        width / 2,
        height / 2,
    ];
}
