import type { Quad, SpriteBatch } from 'love.graphics';
import { MovingPlatform } from '@/dynamic/platforms';
import { Tile } from '@/dynamic/tile';
import { tileType } from '@/dynamic/tiles';
import { newQuad, SpriteSheet } from '@/graphics/spritesheet';
import { cellTransform, tileFrame } from '@/tilemap/render';
import { decodeGid, Tilemap } from '@/tilemap/tiled';

/** Draws the map and its tiles with the art of the tileset. */
export class Scene {
    private readonly quads = new Map<number, Quad>();
    /** One batch per tile layer, with the cells that never change. */
    private readonly batches: SpriteBatch[];

    constructor(
        private readonly tilemap: Tilemap,
        private readonly sheet: SpriteSheet,
        private readonly tileSize: number
    ) {
        this.batches = tilemap.tileLayers.map((layer) => {
            const batch = love.graphics.newSpriteBatch(sheet.image);

            tilemap.data(layer.name).forEach((raw, i) => {
                const cell = decodeGid(raw);

                if (cell.gid > 0 && this.isStatic(cell.gid)) {
                    const x = (i % tilemap.map.width) * tileSize;
                    const y = Math.floor(i / tilemap.map.width) * tileSize;

                    batch.add(
                        this.quad(cell.gid),
                        ...this.transform(raw, x, y)
                    );
                }
            });

            return batch;
        });
    }

    /** Coins and springs change during the game. */
    private isStatic(gid: number): boolean {
        const id = (this.tilemap.property(gid, 'type') || 0) as number;
        const type = id > 0 ? tileType(id) : undefined;

        return !type?.collectible && !type?.trampoline;
    }

    private quad(gid: number): Quad {
        let quad = this.quads.get(gid);

        if (typeof quad == 'undefined') {
            quad = newQuad(tileFrame(this.tilemap, gid), this.sheet.image);
            this.quads.set(gid, quad);
        }

        return quad;
    }

    private transform(raw: number, x: number, y: number) {
        const { tilewidth, tileheight } = this.tilemap.map;

        return cellTransform(
            decodeGid(raw),
            x,
            y,
            this.tileSize,
            tilewidth - 1,
            tileheight - 1
        );
    }

    private drawPlatform(platform: MovingPlatform) {
        const pieces = Math.round(platform.width / this.tileSize);

        love.graphics.setColor(1, 1, 1);

        for (let i = 0; i < pieces; i++) {
            const side = i == 0 ? 'left' : i == pieces - 1 ? 'right' : 'middle';

            this.sheet.draw(
                'terrain_stone_cloud_' + side,
                platform.x + i * this.tileSize,
                platform.y,
                this.tileSize,
                this.tileSize
            );
        }
    }

    /** `tiles` are those still in the game, moving platforms included. */
    draw(tiles: Tile[]) {
        love.graphics.setColor(1, 1, 1);
        this.batches.forEach((batch) => love.graphics.draw(batch));

        tiles.forEach((tile) => {
            if (tile instanceof MovingPlatform) {
                this.drawPlatform(tile);
                return;
            }

            const raw = tile.gid;

            // Without art, the coloured rectangle of the tile type.
            if (typeof raw == 'undefined') {
                love.graphics.setColor(...tile.color);
                love.graphics.rectangle(
                    'fill',
                    tile.x,
                    tile.y,
                    tile.width,
                    tile.height
                );
                return;
            }

            const { gid } = decodeGid(raw);

            if (!this.isStatic(gid)) {
                love.graphics.setColor(1, 1, 1);
                love.graphics.draw(
                    this.sheet.image,
                    this.quad(gid),
                    ...this.transform(raw, tile.x, tile.y)
                );
            }
        });
    }
}
