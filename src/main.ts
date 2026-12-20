import { CreateClosureCallable, PrintLineGenerator } from '@utils/utilities';
import { CollisionSystem, Vector2 } from '@/collision';
import { GridCollision } from '@/broadphase/grid';
import { rangeAxis2D } from '@utils/generator';
import { createColor } from '@utils/colors';
import { viewport } from '@utils/viewport';
import { demoLevel, demoMap, nightLevel, nightMap } from '@/dynamic/level';
import { PlayerSprite } from '@/dynamic/player';
import { Scene } from '@/dynamic/scene';
import { Lighting } from '@/graphics/lighting';
import { loadSpriteSheet, SpriteSheet } from '@/graphics/spritesheet';
import type { Image } from 'love.graphics';
import { tileType } from '@/dynamic/tiles';
import { MovingPlatform, movePlatforms } from '@/dynamic/platforms';
import { Tile } from '@/dynamic/tile';
import { readInputControl, processEntityFromWorld } from '@/dynamic/update';
import RGB from '@/types/color';
import DynamicEntity from '@/dynamic/entities/DynamicEntity';

/* World variables */
const defaultColor: RGB = [1, 1 / 2, 0];
const noTint: RGB = [1, 1, 1];
const skyColor: RGB = createColor(195, 227, 255);
/** The light the player carries in a dark level. */
const lampColor: RGB = [1, 0.9, 0.75];
const lampRadius = 170;
const levels = [
    { map: demoMap, data: demoLevel },
    { map: nightMap, data: nightLevel },
];

/* Player variables */
let player: DynamicEntity;
let playerSprite: PlayerSprite;

/* Game variables */
let current = 0;
let level: Tile[];
let platforms: MovingPlatform[];
let coins: number;
let worldCollisionSystem: CollisionSystem<Tile>;
let scene: Scene;

/* Lighting */
let lighting: Lighting;
let lightingOn = true;
let tileNormals: Image;
let characterNormals: Image;

/* Images, loaded once for every level */
let tileSheet: SpriteSheet;
let backgroundSheet: SpriteSheet;

function startLevel(index: number) {
    const { map, data } = levels[index];
    const { width, height, tileSize, tiles } = data;

    current = index;
    level = [];
    worldCollisionSystem = new GridCollision<Tile>();
    player = new DynamicEntity(
        new Vector2(data.spawn.x, data.spawn.y),
        new Vector2(24, 48),
        defaultColor
    );
    coins = tiles.filter((id) => id > 0 && tileType(id).collectible).length;

    rangeAxis2D(width, height).forEach((v, i) => {
        const id = tiles[i];

        if (id > 0) {
            const tile = new Tile(
                new Vector2(v[0] * tileSize, v[1] * tileSize),
                new Vector2(tileSize, tileSize),
                id,
                tileType(id).color
            );

            tile.gid = data.art?.[i];
            level.push(tile);
        }
    });

    platforms = data.platforms.map((path) => new MovingPlatform(path));
    platforms.forEach((platform) => level.push(platform));

    level.forEach((item) => worldCollisionSystem.add(item));

    scene = new Scene(map, tileSheet, backgroundSheet, tileSize);
}

love.load = () => {
    love.window.setVSync(1);

    tileSheet = loadSpriteSheet('assets/spritesheet-tiles-lab');
    backgroundSheet = loadSpriteSheet('assets/spritesheet-backgrounds-lab');
    playerSprite = new PlayerSprite(
        loadSpriteSheet('assets/spritesheet-characters-default')
    );
    tileNormals = love.graphics.newImage(
        'assets/spritesheet-tiles-lab-normal.png'
    );
    characterNormals = love.graphics.newImage(
        'assets/spritesheet-characters-normal.png'
    );
    lighting = new Lighting();

    startLevel(0);
};

love.update = (dt: number) => {
    const { data } = levels[current];

    movePlatforms(dt, platforms, player, worldCollisionSystem, data);

    player = processEntityFromWorld(
        dt,
        player,
        readInputControl(),
        worldCollisionSystem,
        data,
        level
    );

    if (player.bounced) {
        scene.bounce(player.bounced as Tile);
    }

    if (player.broken) {
        scene.shatter(player.broken as Tile);
    }

    scene.update(dt);
    playerSprite.update(dt, player);
};

function nextLevel() {
    startLevel((current + 1) % levels.length);
}

function toggleFullscreen() {
    const [fullscreen] = love.window.getFullscreen();

    love.window.setFullscreen(!fullscreen);
}

love.keypressed = (key) => {
    if (key == 'f11' || key == 'f') {
        toggleFullscreen();
    } else if (key == 'n') {
        nextLevel();
    } else if (key == 'l') {
        lightingOn = !lightingOn;
    }
};

love.gamepadpressed = (_, button) => {
    if (button == 'back') {
        toggleFullscreen();
    } else if (button == 'y') {
        nextLevel();
    } else if (button == 'leftshoulder') {
        lightingOn = !lightingOn;
    }
};

love.draw = () => {
    const [width, height] = love.graphics.getDimensions();
    const view = viewport(width, height);
    const printLn = CreateClosureCallable(
        new PrintLineGenerator(new Vector2(0, 0), 12)
    );

    const { lights, ambient } = levels[current].data;
    // Darkness shows only with the lighting on.
    const dark = lightingOn ? ambient : undefined;
    const tint = dark || noTint;

    love.graphics.setBackgroundColor(
        skyColor[0] * tint[0],
        skyColor[1] * tint[1],
        skyColor[2] * tint[2]
    );

    // Whole screen pixels, so that no seams show between tiles.
    const snap = (value: number) => Math.floor(value * view.scale) / view.scale;
    const cameraX = snap(view.width / 2 - player.width / 2 - player.x);
    const cameraY = snap(view.height / 2 - player.height / 2 - player.y);

    love.graphics.scale(view.scale);
    scene.drawBackground(cameraX, view.width, view.height, tint);
    love.graphics.translate(cameraX, cameraY);

    if (dark) {
        const x = player.x + player.width / 2;
        const y = player.y + player.height / 2;
        const lamp = { x, y, color: lampColor, radius: lampRadius };

        lighting.apply([lamp, ...(lights || [])], dark, x, y);
        lighting.useNormalMap(tileNormals);
    }

    scene.draw(level);

    if (dark) {
        lighting.useNormalMap(characterNormals);
    }

    playerSprite.draw(player);
    lighting.stop();

    love.graphics.translate(-cameraX, -cameraY);

    // Readable on the day sky and in the dark.
    if (dark) {
        love.graphics.setColor(0.9, 0.9, 1);
    } else {
        love.graphics.setColor(0.15, 0.15, 0.25);
    }

    printLn('FPS: ' + love.timer.getFPS());
    printLn(`Position: [${Math.floor(player.x)}, ${Math.floor(player.y)}]`);
    printLn(`Coins: ${player.score}/${coins}`);

    if (player.isJump) {
        printLn('Move jump: ' + Math.floor(-player.velocity.y));
        printLn('Player is jumping');
    } else {
        printLn('Player is in ground');
    }

    if (player.isSlipping) {
        printLn('Player is sliping');
    }

    printLn(
        `Velocity: [${Math.floor(player.velocity.x)}, ${Math.floor(player.velocity.y)}]`
    );
};
