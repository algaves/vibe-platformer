"""Draws the lab tileset and backgrounds in assets/. Needs Pillow and NumPy.

Every frame is painted from code: a colour image and a height map, from which
the normal map is derived. Run from the repository root.
"""

import numpy as np
from PIL import Image

SIZE = 64
SPACING = 1
COLUMNS = 8
BACKGROUND = 256
STRENGTH = 3.0

# Palette: clean white panels, grey metal, dark outlines, cyan and amber lights.
WHITE = (234, 237, 240)
WHITE_SEAM = (196, 201, 207)
GREY = (112, 119, 128)
GREY_SEAM = (84, 90, 98)
OUTLINE = (58, 62, 68)
METAL = (150, 156, 164)
DARK = (44, 47, 52)
CYAN = (86, 214, 255)
AMBER = (255, 184, 48)
RED = (255, 72, 64)
GREEN = (96, 230, 120)
GLASS = (198, 232, 246)
LIQUID = (64, 170, 190)


class Frame:
    """An RGBA canvas and its height, both SIZE x SIZE unless given."""

    def __init__(self, width=SIZE, height=SIZE):
        self.rgba = np.zeros((height, width, 4), np.float32)
        self.height = np.zeros((height, width), np.float32)

    def rect(self, x0, y0, x1, y1, colour, alpha=255, height=None):
        self.rgba[y0:y1, x0:x1, :3] = colour
        self.rgba[y0:y1, x0:x1, 3] = alpha
        if height is not None:
            self.height[y0:y1, x0:x1] = height

    def shade(self, x0, y0, x1, y1, top, bottom):
        """Multiplies a box by a vertical gradient from `top` to `bottom`."""
        ramp = np.linspace(top, bottom, y1 - y0, dtype=np.float32)[:, None, None]
        self.rgba[y0:y1, x0:x1, :3] *= ramp

    def disc(self, cx, cy, radius, colour, alpha=255, height=None):
        h, w = self.height.shape
        y, x = np.ogrid[:h, :w]
        mask = (x - cx) ** 2 + (y - cy) ** 2 <= radius**2
        self.rgba[mask, :3] = colour
        self.rgba[mask, 3] = alpha
        if height is not None:
            self.height[mask] = height

    def glow(self, cx, cy, radius, colour, strength=1.0):
        """Adds light that fades with distance, without changing the height."""
        h, w = self.height.shape
        y, x = np.mgrid[:h, :w]
        d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / radius
        k = np.clip(1 - d, 0, 1) ** 2 * strength
        self.rgba[..., :3] += k[..., None] * (np.array(colour) - self.rgba[..., :3]) * 0.8
        self.rgba[..., 3] = np.maximum(self.rgba[..., 3], k * 255)


def panel(frame, x0, y0, x1, y1, fill, seam, level=1.0):
    """A bevelled panel with a one pixel seam around it."""
    frame.rect(x0, y0, x1, y1, seam, height=0)
    frame.rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, fill, height=level)
    frame.rect(x0 + 1, y0 + 1, x1 - 1, y0 + 2, tuple(min(255, c + 12) for c in fill))
    frame.rect(x0 + 1, y1 - 2, x1 - 1, y1 - 1, tuple(c - 14 for c in fill))
    frame.shade(x0 + 1, y0 + 1, x1 - 1, y1 - 1, 1.02, 0.95)


def white_block(sides):
    """White wall: four panels, with a dark outline on the exposed `sides`."""
    f = Frame()
    for py in (0, 32):
        for px in (0, 32):
            panel(f, px, py, px + 32, py + 32, WHITE, WHITE_SEAM)
    border = 4
    if 'top' in sides:
        f.rect(0, 0, SIZE, border, OUTLINE, height=0.6)
        f.rect(0, border, SIZE, border + 2, (250, 252, 255))
    if 'bottom' in sides:
        f.rect(0, SIZE - border, SIZE, SIZE, OUTLINE, height=0.6)
    if 'left' in sides:
        f.rect(0, 0, border, SIZE, OUTLINE, height=0.6)
    if 'right' in sides:
        f.rect(SIZE - border, 0, SIZE, SIZE, OUTLINE, height=0.6)
    return f


def grey_block(cracked=False):
    """Grey metal wall with a fine grid; slides are possible along it."""
    f = Frame()
    panel(f, 0, 0, SIZE, SIZE, GREY, GREY_SEAM)
    for i in range(16, SIZE, 16):
        f.rect(i, 1, i + 1, SIZE - 1, GREY_SEAM, height=0.8)
        f.rect(1, i, SIZE - 1, i + 1, GREY_SEAM, height=0.8)
    if cracked:
        rng = np.random.default_rng(7)
        for start in ((10, 6), (40, 20), (22, 44)):
            x, y = start
            for _ in range(18):
                f.rect(x, y, x + 2, y + 2, DARK, height=0)
                x = int(np.clip(x + rng.integers(-1, 3), 1, SIZE - 3))
                y = int(np.clip(y + rng.integers(0, 3), 1, SIZE - 3))
        f.rect(0, 0, SIZE, 3, (210, 150, 40), height=1)
    return f


def floating(side):
    """Floating white slab, two thirds of a tile high, with outline."""
    f = Frame()
    panel(f, 0, 0, SIZE, 40, WHITE, WHITE_SEAM)
    f.rect(0, 0, SIZE, 4, OUTLINE, height=0.6)
    f.rect(0, 36, SIZE, 40, OUTLINE, height=0.6)
    f.rect(0, 40, SIZE, 44, OUTLINE, alpha=120)
    if side == 'left':
        f.rect(0, 0, 4, 40, OUTLINE, height=0.6)
    if side == 'right':
        f.rect(SIZE - 4, 0, SIZE, 40, OUTLINE, height=0.6)
    if side == 'middle':
        f.rect(31, 4, 33, 36, WHITE_SEAM, height=0.2)
    f.rect(8 if side == 'left' else 0, 18, SIZE - 8 if side == 'right' else SIZE, 21, CYAN)
    return f


def catwalk():
    """Grated walkway that can be jumped through from below."""
    f = Frame()
    f.rect(0, 0, SIZE, 14, DARK, height=0.6)
    for x in range(2, SIZE, 6):
        f.rect(x, 2, x + 3, 12, METAL, height=1)
    f.rect(0, 0, SIZE, 2, METAL, height=1)
    for x in (6, SIZE - 10):
        f.rect(x, 14, x + 4, 30, OUTLINE, height=0.4)
    return f


def energy_cell(phase):
    """Collectible: a capsule of cyan light; `phase` 0 or 1 pulses it."""
    f = Frame()
    f.glow(32, 32, 30 if phase else 24, CYAN, 0.7)
    f.rect(24, 14, 40, 50, (40, 120, 160), height=0.7)
    f.rect(26, 16, 38, 48, CYAN if phase else (150, 236, 255), height=1)
    f.rect(22, 10, 42, 16, METAL, height=0.9)
    f.rect(22, 48, 42, 54, METAL, height=0.9)
    f.rect(29, 18, 31, 46, (230, 252, 255))
    return f


def conveyor():
    f = Frame()
    f.rect(0, 0, SIZE, SIZE, DARK, height=0.6)
    f.rect(0, 0, SIZE, 6, METAL, height=1)
    f.rect(0, SIZE - 6, SIZE, SIZE, METAL, height=1)
    for x0 in (4, 36):
        for i in range(12):
            f.rect(x0 + i, 20 + i, x0 + i + 6, 22 + i, AMBER, height=0.8)
            f.rect(x0 + i, 42 - i, x0 + i + 6, 44 - i, AMBER, height=0.8)
    return f


def ladder(top):
    f = Frame()
    for x in (12, 48):
        f.rect(x, 8 if top else 0, x + 4, SIZE, METAL, height=1)
        f.rect(x + 3, 8 if top else 0, x + 4, SIZE, OUTLINE)
    for y in range(12 if top else 4, SIZE, 16):
        f.rect(16, y, 48, y + 4, METAL, height=0.9)
        f.rect(16, y + 3, 48, y + 4, OUTLINE)
    if top:
        f.rect(8, 4, 56, 8, AMBER, height=1)
    return f


def laser_floor():
    """Hazard: an emitter whose red beams fill the tile."""
    f = Frame()
    f.glow(32, 64, 60, RED, 0.6)
    for x in range(8, SIZE, 12):
        f.rect(x, 10, x + 2, 54, RED, height=0.2)
        f.rect(x, 10, x + 1, 54, (255, 200, 190))
    f.rect(0, 54, SIZE, SIZE, DARK, height=0.8)
    f.rect(2, 56, SIZE - 2, 58, RED)
    return f


def launch_pad(extended):
    f = Frame()
    f.rect(4, 52, 60, 64, DARK, height=0.6)
    top = 24 if extended else 40
    if extended:
        f.rect(26, top + 6, 38, 52, METAL, height=0.8)
    f.rect(8, top, 56, top + 8, AMBER, height=1)
    f.rect(8, top, 56, top + 2, (255, 226, 140))
    for x in range(12, 52, 10):
        f.rect(x, top + 3, x + 5, top + 6, DARK)
    f.rect(8, 46, 56, 52, OUTLINE, height=0.7)
    return f


def glass_floor():
    """Polished floor: very little grip."""
    f = Frame()
    panel(f, 0, 0, SIZE, SIZE, GLASS, (160, 200, 220))
    f.rect(0, 0, SIZE, 4, OUTLINE, height=0.6)
    for i in range(24):
        f.rect(10 + i, 40 - i, 12 + i, 41 - i, (245, 252, 255))
    return f


def liquid(surface, phase=0):
    f = Frame()
    f.rect(0, 0, SIZE, SIZE, LIQUID, alpha=170, height=0.5)
    if surface:
        f.rect(0, 0, SIZE, 12, (0, 0, 0), alpha=0, height=0)
        for x in range(SIZE):
            y = int(12 + 3 * np.sin((x / SIZE + phase * 0.5) * 2 * np.pi))
            f.rect(x, 0, x + 1, y, (0, 0, 0), alpha=0, height=0)
            f.rect(x, y, x + 1, y + 2, (170, 240, 250), alpha=230, height=0.6)
    return f


def vent():
    f = Frame()
    f.rect(8, 24, 56, 60, OUTLINE, height=0.5)
    for y in range(28, 58, 6):
        f.rect(12, y, 52, y + 3, METAL, height=1)
    return f


def pipe():
    f = Frame()
    f.rect(26, 0, 38, SIZE, METAL, height=1)
    f.rect(26, 0, 28, SIZE, (190, 196, 204))
    f.rect(22, 20, 42, 26, OUTLINE, height=1)
    f.rect(22, 48, 42, 54, OUTLINE, height=1)
    return f


def railing():
    f = Frame()
    f.rect(0, 30, SIZE, 34, METAL, height=1)
    f.rect(0, 46, SIZE, 49, METAL, height=1)
    for x in (6, 38):
        f.rect(x, 30, x + 4, SIZE, OUTLINE, height=1)
    return f


def floor_lights():
    f = Frame()
    for x in (10, 30, 50):
        f.glow(x + 2, 60, 12, CYAN, 0.8)
        f.rect(x, 58, x + 5, SIZE, CYAN, height=0.5)
    return f


def crate(small):
    """A plain storage cube."""
    f = Frame()
    a = 20 if small else 8
    panel(f, a, a, SIZE - a + (0 if small else 0), SIZE, WHITE, OUTLINE)
    f.rect(a, a, SIZE - a, a + 3, OUTLINE, height=1)
    f.rect(a + 6, SIZE - 8, SIZE - a - 6, SIZE - 5, GREY_SEAM)
    return f


def canister():
    f = Frame()
    f.rect(20, 18, 44, SIZE, GREY, height=1)
    f.rect(20, 18, 24, SIZE, (150, 156, 164))
    f.rect(18, 14, 46, 20, OUTLINE, height=1)
    f.rect(24, 34, 40, 44, AMBER, height=1)
    return f


def sign_right():
    f = Frame()
    f.rect(29, 30, 35, SIZE, OUTLINE, height=0.8)
    f.rect(8, 8, 56, 36, OUTLINE, height=1)
    f.rect(10, 10, 54, 34, (250, 252, 255), height=1)
    for i in range(10):
        f.rect(30 + i, 12 + i, 32 + i, 32 - i, CYAN)
    f.rect(16, 20, 32, 24, CYAN)
    return f


def status_light(on, colour):
    """Wall lamp; two frames make it blink."""
    f = Frame()
    if on:
        f.glow(32, 30, 30, colour, 0.8)
    f.rect(22, 16, 42, 44, OUTLINE, height=0.8)
    f.rect(25, 19, 39, 41, colour if on else tuple(c // 3 for c in colour), height=1)
    return f


def exit_light(phase):
    """Goal marker: a green beacon on a post."""
    f = Frame()
    f.rect(29, 24, 35, SIZE, OUTLINE, height=0.8)
    f.glow(32, 16, 24 if phase else 18, GREEN, 0.9)
    f.disc(32, 16, 9, GREEN, height=1)
    f.disc(30, 13, 3, (220, 255, 225))
    return f


def window():
    f = Frame()
    f.rect(4, 4, 60, 60, OUTLINE, height=1)
    f.rect(8, 8, 56, 56, (150, 196, 214), alpha=200, height=0.2)
    for i in range(20):
        f.rect(14 + i, 34 - i, 16 + i, 35 - i, (225, 245, 252), alpha=220)
    return f


TILES = [
    ('wall_center', lambda: white_block(())),
    ('wall_top', lambda: white_block(('top',))),
    ('wall_top_left', lambda: white_block(('top', 'left'))),
    ('wall_top_right', lambda: white_block(('top', 'right'))),
    ('wall_left', lambda: white_block(('left',))),
    ('wall_right', lambda: white_block(('right',))),
    ('wall_bottom', lambda: white_block(('bottom',))),
    ('wall_vertical_top', lambda: white_block(('top', 'left', 'right'))),
    ('wall_vertical_middle', lambda: white_block(('left', 'right'))),
    ('slab_left', lambda: floating('left')),
    ('slab_middle', lambda: floating('middle')),
    ('slab_right', lambda: floating('right')),
    ('metal_wall', lambda: grey_block()),
    ('metal_cracked', lambda: grey_block(True)),
    ('catwalk', catwalk),
    ('cell_a', lambda: energy_cell(0)),
    ('cell_b', lambda: energy_cell(1)),
    ('conveyor', conveyor),
    ('ladder_middle', lambda: ladder(False)),
    ('ladder_top', lambda: ladder(True)),
    ('laser_floor', laser_floor),
    ('launch_pad', lambda: launch_pad(False)),
    ('launch_pad_out', lambda: launch_pad(True)),
    ('glass_floor', glass_floor),
    ('liquid', lambda: liquid(False)),
    ('liquid_top_a', lambda: liquid(True, 0)),
    ('liquid_top_b', lambda: liquid(True, 1)),
    ('vent', vent),
    ('pipe', pipe),
    ('railing', railing),
    ('floor_lights', floor_lights),
    ('crate', lambda: crate(False)),
    ('crate_small', lambda: crate(True)),
    ('canister', canister),
    ('sign_right', sign_right),
    ('lamp_a', lambda: status_light(True, AMBER)),
    ('lamp_b', lambda: status_light(False, AMBER)),
    ('exit_a', lambda: exit_light(0)),
    ('exit_b', lambda: exit_light(1)),
    ('window', window),
]


def normals(height):
    """Normal map of a height map: x to the right, y down, z to the viewer."""
    dx = np.zeros_like(height)
    dy = np.zeros_like(height)
    dx[:, 1:-1] = height[:, 2:] - height[:, :-2]
    dy[1:-1, :] = height[2:, :] - height[:-2, :]
    n = np.stack([-dx * STRENGTH, -dy * STRENGTH, np.ones_like(height)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return ((n + 1) * 127.5).round().astype(np.uint8)


def to_image(rgba):
    return Image.fromarray(np.clip(rgba, 0, 255).round().astype(np.uint8), 'RGBA')


def atlas(image_name, frames):
    lines = [f'<TextureAtlas imagePath="{image_name}">']
    for name, (x, y, w, h) in frames:
        lines.append(
            f'\t<SubTexture name="{name}" x="{x}" y="{y}" width="{w}" height="{h}"/>'
        )
    return '\n'.join(lines + ['</TextureAtlas>', ''])


def tiles():
    rows = -(-len(TILES) // COLUMNS)
    side = COLUMNS * (SIZE + SPACING) - SPACING
    height = rows * (SIZE + SPACING) - SPACING
    colour = Image.new('RGBA', (side, height), (0, 0, 0, 0))
    normal = Image.new('RGB', (side, height), (128, 128, 255))
    frames = []

    for i, (name, draw) in enumerate(TILES):
        x = (i % COLUMNS) * (SIZE + SPACING)
        y = (i // COLUMNS) * (SIZE + SPACING)
        frame = draw()
        colour.paste(to_image(frame.rgba), (x, y))
        normal.paste(Image.fromarray(normals(frame.height), 'RGB'), (x, y))
        frames.append((name, (x, y, SIZE, SIZE)))

    colour.save('assets/spritesheet-tiles-lab.png')
    normal.save('assets/spritesheet-tiles-lab-normal.png')
    with open('assets/spritesheet-tiles-lab.xml', 'w') as file:
        file.write(atlas('spritesheet-tiles-lab.png', frames))
    print('tiles', colour.size, len(frames))


def background_wall(dark):
    """Distant wall of panels, lit from above; `dark` for the lower half."""
    f = Frame(BACKGROUND, BACKGROUND)
    fill = (150, 157, 166) if not dark else (122, 129, 138)
    seam = (132, 139, 148) if not dark else (102, 108, 117)
    step = 64
    for y in range(0, BACKGROUND, step):
        for x in range(0, BACKGROUND, step):
            panel(f, x, y, x + step, y + step, fill, seam)
    f.shade(0, 0, BACKGROUND, BACKGROUND, 1.0, 0.92)
    if dark:
        f.rect(0, BACKGROUND - 40, BACKGROUND, BACKGROUND - 36, (92, 98, 106))
        for x in range(16, BACKGROUND, 64):
            f.rect(x, 96, x + 32, 160, (84, 96, 106))
            f.rect(x + 2, 98, x + 30, 158, (118, 150, 166))
    return f


def backgrounds():
    names = [('background_lab_upper', False), ('background_lab', True)]
    side = len(names) * (BACKGROUND + SPACING) - SPACING
    image = Image.new('RGBA', (side, BACKGROUND), (0, 0, 0, 0))
    frames = []
    for i, (name, dark) in enumerate(names):
        x = i * (BACKGROUND + SPACING)
        image.paste(to_image(background_wall(dark).rgba), (x, 0))
        frames.append((name, (x, 0, BACKGROUND, BACKGROUND)))
    image.save('assets/spritesheet-backgrounds-lab.png')
    with open('assets/spritesheet-backgrounds-lab.xml', 'w') as file:
        file.write(atlas('spritesheet-backgrounds-lab.png', frames))
    print('backgrounds', image.size)


if __name__ == '__main__':
    tiles()
    backgrounds()
