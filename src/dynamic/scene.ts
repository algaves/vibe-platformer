import type { Quad, SpriteBatch } from 'love.graphics';
import { Debris } from '@/dynamic/debris';
import { MovingPlatform } from '@/dynamic/platforms';
import { Tile } from '@/dynamic/tile';
import { tileType } from '@/dynamic/tiles';
import { Animator, Clip } from '@/graphics/animator';
import { newQuad, SpriteSheet } from '@/graphics/spritesheet';
import { cellTransform, tileFrame } from '@/tilemap/render';
import { decodeGid, property, Tilemap } from '@/tilemap/tiled';
import RGB from '@/types/color';

/** How much slower than the map the background scrolls. */
const PARALLAX = 0.3;
const BACKGROUND_SIZE = 256;

const springClips: Record<string, Clip<string>> = {
    bounce: {
        frames: [
            { value: 'launch_pad_out', duration: 0.2 },
            { value: 'launch_pad', duration: 0 },
        ],
        loop: false,
    },
};

/** Draws the map and its tiles with the art of the tileset. */
export class Scene {
    private readonly quads = new Map<number, Quad>();
    /** One batch per tile layer, with the cells that never change. */
    private readonly batches: SpriteBatch[];

    /** By gid, for the tiles animated in the tileset. */
    private readonly animations = new Map<number, Animator<number>>();
    private readonly springs = new Map<Tile, Animator<string>>();
    private debris: Debris[] = [];
    /** Animated cells of the layers that are only scenery. */
    private readonly scenery: { raw: number; x: number; y: number }[] = [];

    constructor(
        private readonly tilemap: Tilemap,
        private readonly sheet: SpriteSheet,
        private readonly backgrounds: SpriteSheet,
        private readonly tileSize: number
    ) {
        const { firstgid, tiles } = tilemap.tileset;

        tiles?.forEach((tile) => {
            if (tile.animation) {
                const frames = tile.animation.map((frame) => ({
                    value: firstgid + frame.tileid,
                    duration: frame.duration / 1000,
                }));

                this.animations.set(
                    firstgid + tile.id,
                    new Animator({ idle: { frames, loop: true } }, 'idle')
                );
            }
        });

        this.batches = tilemap.tileLayers.map((layer) => {
            const batch = love.graphics.newSpriteBatch(sheet.image);

            tilemap.data(layer.name).forEach((raw, i) => {
                const cell = decodeGid(raw);

                const x = (i % tilemap.map.width) * tileSize;
                const y = Math.floor(i / tilemap.map.width) * tileSize;

                if (layer.name != 'game' && this.animations.has(cell.gid)) {
                    this.scenery.push({ raw, x, y });
                } else if (
                    cell.gid > 0 &&
                    (layer.name != 'game' || this.isStatic(cell.gid))
                ) {
                    batch.add(
                        this.quad(cell.gid),
                        ...this.transform(raw, x, y)
                    );
                }
            });

            return batch;
        });
    }

    /** Coins, springs, blocks and animated tiles change during the game. */
    private isStatic(gid: number): boolean {
        const id = (this.tilemap.property(gid, 'type') || 0) as number;
        const type = id > 0 ? tileType(id) : undefined;

        return (
            !this.animations.has(gid) &&
            !type?.collectible &&
            !type?.trampoline &&
            !type?.breakable
        );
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

    /** Draws a cell, showing the current frame if it is animated. */
    private drawCell(raw: number, x: number, y: number) {
        const { gid } = decodeGid(raw);

        love.graphics.setColor(1, 1, 1);
        love.graphics.draw(
            this.sheet.image,
            this.quad(this.animations.get(gid)?.value || gid),
            ...this.transform(raw, x, y)
        );
    }

    /** Extends a spring that has just launched someone. */
    bounce(tile: Tile) {
        this.springs.set(tile, new Animator(springClips, 'bounce'));
    }

    /** Sends the pieces of a broken block flying. */
    shatter(tile: Tile) {
        this.debris.push(new Debris(tile.x, tile.y, this.tileSize));
    }

    update(dt: number) {
        this.debris.forEach((debris) => debris.update(dt));
        this.debris = this.debris.filter((debris) => !debris.done);
        this.animations.forEach((animation) => animation.update(dt));
        this.springs.forEach((animation) => animation.update(dt));
    }

    private drawPlatform(platform: MovingPlatform) {
        const pieces = Math.round(platform.width / this.tileSize);

        love.graphics.setColor(1, 1, 1);

        for (let i = 0; i < pieces; i++) {
            const side = i == 0 ? 'left' : i == pieces - 1 ? 'right' : 'middle';

            this.sheet.draw(
                'slab_' + side,
                platform.x + i * this.tileSize,
                platform.y,
                this.tileSize,
                this.tileSize
            );
        }
    }

    /**
     * Fills the screen behind the map: the upper wall, repeated up to the top
     * of the screen, over the lower one named by the `background` property
     * of the map. Draw it before moving the camera.
     */
    drawBackground(cameraX: number, width: number, height: number, tint: RGB) {
        const landscape = property(this.tilemap.map, 'background') as string;
        const offset = (cameraX * PARALLAX) % BACKGROUND_SIZE;
        const start =
            ((offset + BACKGROUND_SIZE) % BACKGROUND_SIZE) - BACKGROUND_SIZE;
        const horizon = height - BACKGROUND_SIZE;

        love.graphics.setColor(...tint);

        for (let x = start; x < width; x += BACKGROUND_SIZE) {
            for (
                let y = horizon - BACKGROUND_SIZE;
                y > -BACKGROUND_SIZE;
                y -= BACKGROUND_SIZE
            ) {
                this.backgrounds.draw(
                    'background_lab_upper',
                    x,
                    y,
                    BACKGROUND_SIZE,
                    BACKGROUND_SIZE
                );
            }
            this.backgrounds.draw(
                landscape,
                x,
                horizon,
                BACKGROUND_SIZE,
                BACKGROUND_SIZE
            );
        }
    }

    /** `tiles` are those still in the game, moving platforms included. */
    draw(tiles: Tile[]) {
        love.graphics.setColor(1, 1, 1);
        this.batches.forEach((batch) => love.graphics.draw(batch));
        this.scenery.forEach(({ raw, x, y }) => this.drawCell(raw, x, y));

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

            const spring = this.springs.get(tile);

            if (spring && spring.value == 'launch_pad_out') {
                love.graphics.setColor(1, 1, 1);
                this.sheet.draw(
                    spring.value,
                    tile.x,
                    tile.y,
                    tile.width,
                    tile.height
                );
            } else if (!this.isStatic(decodeGid(raw).gid)) {
                this.drawCell(raw, tile.x, tile.y);
            }
        });

        love.graphics.setColor(1, 1, 1);
        this.debris.forEach((debris) => {
            debris.pieces.forEach((piece) => {
                this.sheet.draw(
                    'metal_cracked',
                    piece.x - this.tileSize / 2,
                    piece.y - this.tileSize / 2,
                    this.tileSize,
                    this.tileSize
                );
            });
        });
    }
}
