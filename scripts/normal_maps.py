"""Builds the normal maps of the spritesheets in assets/. Needs Pillow.

The height of a frame is its shape (alpha) minus its dark outlines, blurred, so
that every shape gets a bevel. Run from the repository root.
"""

import xml.etree.ElementTree as ElementTree

from PIL import Image, ImageChops, ImageFilter

SHEETS = ('tiles', 'characters', 'enemies')
OUTLINE = 80
BLUR = 3
STRENGTH = 6.0
FLAT = (128, 128, 255, 255)


def frame_normals(frame):
    """Normals of one frame: x to the right, y down, z towards the viewer."""
    width, height = frame.size
    inner = frame.convert('L').point(lambda v: 0 if v < OUTLINE else 255)
    shape = ImageChops.multiply(frame.getchannel('A'), inner)
    depth = shape.filter(ImageFilter.GaussianBlur(BLUR)).load()
    normals = Image.new('RGBA', frame.size, FLAT)
    pixels = normals.load()

    # Neighbours are clamped to the frame, so tiles side by side stay flat.
    for y in range(height):
        for x in range(width):
            dx = depth[min(x + 1, width - 1), y] - depth[max(x - 1, 0), y]
            dy = depth[x, min(y + 1, height - 1)] - depth[x, max(y - 1, 0)]
            nx, ny = -dx / 255 * STRENGTH, -dy / 255 * STRENGTH
            length = (nx * nx + ny * ny + 1) ** 0.5
            pixels[x, y] = tuple(
                round((v / length + 1) * 127.5) for v in (nx, ny, 1)
            ) + (255,)

    return normals


def main():
    for name in SHEETS:
        path = f'assets/spritesheet-{name}-default'
        sheet = Image.open(path + '.png').convert('RGBA')
        result = Image.new('RGBA', sheet.size, FLAT)

        for frame in ElementTree.parse(path + '.xml').getroot():
            x, y, w, h = (int(frame.get(k)) for k in ('x', 'y', 'width', 'height'))
            result.paste(frame_normals(sheet.crop((x, y, x + w, y + h))), (x, y))

        result.convert('RGB').save(f'assets/spritesheet-{name}-normal.png', optimize=True)
        print(name, result.size)

    sword = Image.open('assets/sword.png').convert('RGBA')
    frame_normals(sword).convert('RGB').save('assets/sword-normal.png', optimize=True)


if __name__ == '__main__':
    main()
