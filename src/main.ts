import { CreateClosureCallable, PrintLineGenerator } from '@utils/utilities';
import { Vector2 } from '@/collision';
import { Actors } from '@/dynamic/actors';
import { World } from '@/dynamic/world';
import { createColor } from '@utils/colors';
import { viewport } from '@utils/viewport';
import { demoLevel, demoMap, nightLevel, nightMap } from '@/dynamic/level';
import { PlayerSprite } from '@/dynamic/player';
import { Scene } from '@/dynamic/scene';
import { Lighting } from '@/graphics/lighting';
import { loadSpriteSheet, SpriteSheet } from '@/graphics/spritesheet';
import type { Image } from 'love.graphics';
import { Tile } from '@/dynamic/tile';
import RGB from '@/types/color';

/* World variables */
const noTint: RGB = [1, 1, 1];
const skyColor: RGB = createColor(195, 227, 255);
/** The light the player carries in a dark level. */
const lampColor: RGB = [1, 0.9, 0.75];
const lampRadius = 170;
const ballLightRadius = 90;
const levels = [
    { map: demoMap, data: demoLevel },
    { map: nightMap, data: nightLevel },
];

/* Game variables */
let current = 0;
let world: World;
let scene: Scene;
let actors: Actors;
let playerSprite: PlayerSprite;

/* Lighting */
let lighting: Lighting;
let lightingOn = true;
let tileNormals: Image;
let characterNormals: Image;
let enemyNormals: Image;
let swordNormals: Image;

/* Images, loaded once for every level */
let tileSheet: SpriteSheet;
let backgroundSheet: SpriteSheet;

function startLevel(index: number) {
    const { map, data } = levels[index];

    current = index;
    world = new World(data);
    scene = new Scene(map, tileSheet, backgroundSheet, data.tileSize);
}

love.load = () => {
    love.window.setVSync(1);

    tileSheet = loadSpriteSheet('assets/spritesheet-tiles-default');
    backgroundSheet = loadSpriteSheet('assets/spritesheet-backgrounds-default');
    playerSprite = new PlayerSprite(
        loadSpriteSheet('assets/spritesheet-characters-default')
    );
    actors = new Actors(
        tileSheet,
        loadSpriteSheet('assets/spritesheet-enemies-default'),
        love.graphics.newImage('assets/sword.png'),
        demoLevel.tileSize
    );
    tileNormals = love.graphics.newImage('assets/spritesheet-tiles-normal.png');
    characterNormals = love.graphics.newImage(
        'assets/spritesheet-characters-normal.png'
    );
    enemyNormals = love.graphics.newImage(
        'assets/spritesheet-enemies-normal.png'
    );
    swordNormals = love.graphics.newImage('assets/sword-normal.png');
    lighting = new Lighting();

    startLevel(0);
};

love.update = (dt: number) => {
    world.update(dt);

    if (world.player.bounced) {
        scene.bounce(world.player.bounced as Tile);
    }

    world.broken.forEach((tile) => scene.shatter(tile));

    scene.update(dt);
    playerSprite.update(dt, world.player);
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
    } else if (key == 'j') {
        world.attack();
    } else if (key == 'k') {
        world.throwBall();
    } else if (key == 'e') {
        world.interact();
    }
};

love.gamepadpressed = (_, button) => {
    if (button == 'back') {
        toggleFullscreen();
    } else if (button == 'start') {
        nextLevel();
    } else if (button == 'leftshoulder') {
        lightingOn = !lightingOn;
    } else if (button == 'b') {
        world.attack();
    } else if (button == 'rightshoulder') {
        world.throwBall();
    } else if (button == 'y') {
        world.interact();
    }
};

love.draw = () => {
    const { player } = world;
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
        const glows = world.balls.map((ball) => ({
            x: ball.x,
            y: ball.y,
            color: ball.color,
            radius: ballLightRadius,
        }));

        lighting.apply([lamp, ...glows, ...(lights || [])], dark, x, y);
    }

    /** The normal map of what is drawn next. */
    const normals = (image: Image) => {
        if (dark) {
            lighting.useNormalMap(image);
        }
    };

    normals(tileNormals);
    scene.draw(world.tiles);
    actors.drawThings(world);
    normals(enemyNormals);
    actors.drawEnemies(world);
    normals(characterNormals);
    playerSprite.draw(player);
    normals(swordNormals);
    actors.drawSword(world);
    lighting.stop();
    actors.drawBalls(world);

    love.graphics.translate(-cameraX, -cameraY);

    // Readable on the day sky and in the dark.
    if (dark) {
        love.graphics.setColor(0.9, 0.9, 1);
    } else {
        love.graphics.setColor(0.15, 0.15, 0.25);
    }

    printLn('FPS: ' + love.timer.getFPS());
    printLn(`Position: [${Math.floor(player.x)}, ${Math.floor(player.y)}]`);
    printLn(`Coins: ${player.score}/${world.coins}`);
    printLn('J: sword   K: ball   E: use');

    const { keys, reading } = world.interaction;

    if (keys.length > 0) {
        printLn('Keys: ' + keys.join(', '));
    }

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

    if (reading) {
        love.graphics.printf(
            reading.text,
            0,
            view.height / 4,
            view.width,
            'center'
        );
    }
};
