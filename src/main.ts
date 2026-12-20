import { CreateClosureCallable, PrintLineGenerator } from '@utils/utilities';
import { CollisionSystem, Vector2 } from '@/collision';
import { GridCollision } from '@/broadphase/grid';
import { rangeAxis2D } from '@utils/generator';
import { createColor } from '@utils/colors';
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
let sizeWindows: [number, number];
let worldCollisionSystem: CollisionSystem<Tile>;
let scene: Scene;
const backgroundColor: [number, number, number] = createColor(195, 227, 255);

love.load = () => {
    love.window.setVSync(1);

    const size = love.window.getMode();

    level = [];
    sizeWindows = [size[0], size[1]];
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

    scene.update(dt);
    playerSprite.update(dt, player);
};

love.draw = () => {
    const screenSize = new Vector2(...sizeWindows);
    const printLn = CreateClosureCallable(
        new PrintLineGenerator(new Vector2(0, 0), 12)
    );

    love.graphics.setBackgroundColor(backgroundColor);

    // Whole pixels, so that no seams show between tiles.
    const cameraX = Math.floor(screenSize.x / 2 - player.width / 2 - player.x);
    const cameraY = Math.floor(screenSize.y / 2 - player.height / 2 - player.y);

    scene.drawBackground(cameraX, screenSize.x, screenSize.y);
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
