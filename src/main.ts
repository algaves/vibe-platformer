import { CreateClosureCallable, PrintLineGenerator } from '@utils/utilities';
import { CollisionSystem, Vector2 } from '@/collision';
import { GridCollision } from '@/broadphase/grid';
import { rangeAxis2D } from '@utils/generator';
import { createColor } from '@utils/colors';
import { viewport } from '@utils/viewport';
import { demoLevel, demoMap } from '@/dynamic/level';
import { PlayerSprite } from '@/dynamic/player';
import { Scene } from '@/dynamic/scene';
import { loadSpriteSheet } from '@/graphics/spritesheet';
import { tileType } from '@/dynamic/tiles';
import { MovingPlatform, movePlatforms } from '@/dynamic/platforms';
import { Tile } from '@/dynamic/tile';
import { readInputControl, processEntityFromWorld } from '@/dynamic/update';
import RGB from '@/types/color';
import DynamicEntity from '@/dynamic/entities/DynamicEntity';

/* World variables */
const defaultColor: RGB = [1, 1 / 2, 0];

/* Player variables */
let player: DynamicEntity;
let playerSprite: PlayerSprite;

/* Game variables */
let level: Tile[];
let platforms: MovingPlatform[];
const coins = demoLevel.tiles.filter(
    (id) => id > 0 && tileType(id).collectible
).length;
let worldCollisionSystem: CollisionSystem<Tile>;
let scene: Scene;
const backgroundColor: [number, number, number] = createColor(195, 227, 255);

love.load = () => {
    love.window.setVSync(1);

    level = [];
    worldCollisionSystem = new GridCollision<Tile>();
    player = new DynamicEntity(
        new Vector2(demoLevel.spawn.x, demoLevel.spawn.y),
        new Vector2(24, 48),
        defaultColor
    );

    const { width, height, tileSize, tiles } = demoLevel;

    rangeAxis2D(width, height).forEach((v, i) => {
        const id = tiles[i];

        if (id > 0) {
            const tile = new Tile(
                new Vector2(v[0] * tileSize, v[1] * tileSize),
                new Vector2(tileSize, tileSize),
                id,
                tileType(id).color
            );

            tile.gid = demoLevel.art?.[i];
            level.push(tile);
        }
    });

    platforms = demoLevel.platforms.map((path) => new MovingPlatform(path));
    platforms.forEach((platform) => level.push(platform));

    level.forEach((item) => worldCollisionSystem.add(item));

    scene = new Scene(
        demoMap,
        loadSpriteSheet('assets/spritesheet-tiles-default'),
        loadSpriteSheet('assets/spritesheet-backgrounds-default'),
        tileSize
    );
    playerSprite = new PlayerSprite(
        loadSpriteSheet('assets/spritesheet-characters-default')
    );
};

love.update = (dt: number) => {
    movePlatforms(dt, platforms, player, worldCollisionSystem, demoLevel);

    player = processEntityFromWorld(
        dt,
        player,
        readInputControl(),
        worldCollisionSystem,
        demoLevel,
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

function toggleFullscreen() {
    const [fullscreen] = love.window.getFullscreen();

    love.window.setFullscreen(!fullscreen);
}

love.keypressed = (key) => {
    if (key == 'f11' || key == 'f') {
        toggleFullscreen();
    }
};

love.gamepadpressed = (_, button) => {
    if (button == 'back') {
        toggleFullscreen();
    }
};

love.draw = () => {
    const [width, height] = love.graphics.getDimensions();
    const view = viewport(width, height);
    const printLn = CreateClosureCallable(
        new PrintLineGenerator(new Vector2(0, 0), 12)
    );

    love.graphics.setBackgroundColor(backgroundColor);

    // Whole screen pixels, so that no seams show between tiles.
    const snap = (value: number) => Math.floor(value * view.scale) / view.scale;
    const cameraX = snap(view.width / 2 - player.width / 2 - player.x);
    const cameraY = snap(view.height / 2 - player.height / 2 - player.y);

    love.graphics.scale(view.scale);
    scene.drawBackground(cameraX, view.width, view.height);
    love.graphics.translate(cameraX, cameraY);

    scene.draw(level);

    playerSprite.draw(player);

    love.graphics.translate(-cameraX, -cameraY);

    love.graphics.setColor(0.15, 0.15, 0.25);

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
