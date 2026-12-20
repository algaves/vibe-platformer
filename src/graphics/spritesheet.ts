import type { Image, Quad } from 'love.graphics';

/* Named or grid frames cut out of one image. */

export interface Frame {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

const attribute = (tag: string, name: string): string =>
    tag.split(` ${name}="`)[1].split('"')[0];

/** Frames of a `TextureAtlas` XML, by name. */
export function parseAtlas(xml: string): Map<string, Frame> {
    const frames = new Map<string, Frame>();

    xml.split('<SubTexture')
        .slice(1)
        .forEach((tag) => {
            frames.set(attribute(tag, 'name'), {
                x: Number(attribute(tag, 'x')),
                y: Number(attribute(tag, 'y')),
                width: Number(attribute(tag, 'width')),
                height: Number(attribute(tag, 'height')),
            });
        });

    return frames;
}

/** Frame `index`, counted by rows, of a grid such as a Tiled tileset. */
export function gridFrame(
    index: number,
    columns: number,
    width: number,
    height: number,
    spacing = 0,
    margin = 0
): Frame {
    return {
        x: margin + (index % columns) * (width + spacing),
        y: margin + Math.floor(index / columns) * (height + spacing),
        width,
        height,
    };
}

/**
 * A quad half a pixel smaller on each side, so that scaling does not sample
 * the neighbouring frame.
 */
export function newQuad(frame: Frame, image: Image) {
    const [width, height] = image.getDimensions();

    return love.graphics.newQuad(
        frame.x + 0.5,
        frame.y + 0.5,
        frame.width - 1,
        frame.height - 1,
        width,
        height
    );
}

export class SpriteSheet {
    private readonly quads = new Map<string, Quad>();

    constructor(
        public readonly image: Image,
        public readonly frames: Map<string, Frame>
    ) {}

    frame(name: string): Frame {
        const frame = this.frames.get(name);

        if (typeof frame == 'undefined') {
            throw new Error('Unknown frame: ' + name);
        }

        return frame;
    }

    quad(name: string): Quad {
        let quad = this.quads.get(name);

        if (typeof quad == 'undefined') {
            quad = newQuad(this.frame(name), this.image);
            this.quads.set(name, quad);
        }

        return quad;
    }

    /** Draws a frame stretched to `width` x `height`. */
    draw(name: string, x: number, y: number, width: number, height: number) {
        const frame = this.frame(name);

        love.graphics.draw(
            this.image,
            this.quad(name),
            x,
            y,
            0,
            width / (frame.width - 1),
            height / (frame.height - 1)
        );
    }
}

/** Loads `<path>.png` and its `<path>.xml` atlas. */
export function loadSpriteSheet(path: string): SpriteSheet {
    const [xml] = love.filesystem.read(path + '.xml');

    return new SpriteSheet(
        love.graphics.newImage(path + '.png'),
        parseAtlas(xml as string)
    );
}
