"""Builds the character spritesheet from "Platformer Animations".

The source, by Clint Bellanger (CC-BY 3.0), is in
assets/source/platformer-animations/. This keeps its 64x64 frames, adds a dark
outline so that the grey figure stands out from the lab walls, and names every
frame in a TextureAtlas XML. Needs Pillow. Run from the repository root.
"""

from PIL import Image, ImageChops, ImageFilter

SOURCE = 'assets/source/platformer-animations/platformer_sprites_base.png'
OUTPUT = 'assets/spritesheet-character'
SIZE = 64
COLUMNS = 8
OUTLINE = (40, 44, 50, 255)

# Animations of the source, in the order of its frames.
ANIMATIONS = [
    ('stance', 4),
    ('run', 8),
    ('swing', 4),
    ('block', 2),
    ('hit', 6),
    ('cast', 4),
    ('bow', 4),
    ('walk', 8),
    ('duck', 2),
    ('jump', 6),
    ('ascend', 8),
    ('descend', 8),
    ('stand', 1),
]


def outlined(image):
    """`image` over a one pixel dark outline of its shape."""
    alpha = image.getchannel('A').point(lambda v: 255 if v > 64 else 0)
    grown = alpha.filter(ImageFilter.MaxFilter(3))
    edge = ImageChops.subtract(grown, alpha)
    result = Image.new('RGBA', image.size, (0, 0, 0, 0))
    result.paste(Image.new('RGBA', image.size, OUTLINE), mask=edge)
    result.alpha_composite(image)
    return result


def main():
    sheet = outlined(Image.open(SOURCE).convert('RGBA'))
    sheet.save(OUTPUT + '.png')

    lines = ['<TextureAtlas imagePath="spritesheet-character.png">']
    index = 0
    for name, count in ANIMATIONS:
        for frame in range(count):
            x, y = (index % COLUMNS) * SIZE, (index // COLUMNS) * SIZE
            lines.append(
                f'\t<SubTexture name="{name}_{frame}" x="{x}" y="{y}"'
                f' width="{SIZE}" height="{SIZE}"/>'
            )
            index += 1

    with open(OUTPUT + '.xml', 'w') as file:
        file.write('\n'.join(lines + ['</TextureAtlas>', '']))
    print('character', sheet.size, index)


if __name__ == '__main__':
    main()
