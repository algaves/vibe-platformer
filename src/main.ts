import { CreateClosureCallable, PrintLineGenerator } from '@utils/utilities';
import { CollisionSystem, LinearCollision, Vector2 } from '@/collision';
import { rangeAxis2D } from '@utils/generator';
import { createColor } from '@utils/colors';
import { demoLevel } from '@/dynamic/level';
import { tileType } from '@/dynamic/tiles';
import { Tile } from '@/dynamic/tile';
import {
    updateEntity,
    readInputControl,
    processEntityFromWorld,
} from '@/dynamic/update';
import RGB from '@/types/color';
import DynamicEntity from '@/dynamic/entities/DynamicEntity';

/* World variables */
const defaultColor: RGB = [1, 1 / 2, 0];
const defaultSpeedGravity = 2000;
const defaultMoveSpeed = 100;
const defaultDeceleration: Vector2 = new Vector2(0.7);

/* Player variables */
let player: DynamicEntity;

/* Game variables */
let level: Tile[];
let sizeWindows: [number, number];
let worldCollisionSystem: CollisionSystem<Tile>;
const backgroundColor: [number, number, number] = createColor(92, 164, 240);

/**/
let moving = new Vector2();

love.load = () => {
    love.window.setVSync(1);

    const size = love.window.getMode();

    level = [];
    sizeWindows = [size[0], size[1]];
    worldCollisionSystem = new LinearCollision<Tile>();
    player = new DynamicEntity(
        new Vector2(demoLevel.spawn.x, demoLevel.spawn.y),
        new Vector2(24, 48),
        defaultSpeedGravity,
        defaultMoveSpeed,
        defaultColor
    );

    player.jumpGravity = defaultSpeedGravity;
    player.moveSpeed = defaultMoveSpeed;

    const { width, height, tileSize, tiles } = demoLevel;

    rangeAxis2D(width, height).forEach((v, i) => {
        const id = tiles[i];

        if (id > 0) {
            level.push(
                new Tile(
                    new Vector2(v[0] * tileSize, v[1] * tileSize),
                    new Vector2(tileSize, tileSize),
                    id,
                    tileType(id).color
                )
            );
        }
    });

    level.forEach((item) => worldCollisionSystem.add(item));
};

love.update = (dt: number) => {
    const input = readInputControl();

    moving = updateEntity(
        dt,
        defaultMoveSpeed,
        moving.mul(defaultDeceleration),
        input
    );

    if (moving.x >= 7) {
        moving.x = 7;
    } else if (moving.x <= -7) {
        moving.x = -7;
    }

    player = processEntityFromWorld(
        dt,
        player,
        moving,
        input,
        worldCollisionSystem,
        demoLevel,
        level
    );
};

love.draw = () => {
    const screenSize = new Vector2(...sizeWindows);
    const printLn = CreateClosureCallable(
        new PrintLineGenerator(new Vector2(0, 0), 12)
    );

    love.graphics.setBackgroundColor(backgroundColor);

    love.graphics.translate(
        -(player.width / 2 + player.x) + screenSize.x / 2,
        -(player.height / 2 + player.y) + screenSize.y / 2
    );

    const [r, g, b] = player.color;

    love.graphics.setColor(r, g, b);
    love.graphics.rectangle(
        'fill',
        player.x,
        player.y,
        player.width,
        player.height
    );

    level.forEach((item) => {
        love.graphics.setColor(...item.color);
        love.graphics.rectangle(
            'fill',
            item.x,
            item.y,
            item.width,
            item.height
        );
    });

    love.graphics.translate(
        player.width / 2 + player.x - screenSize.x / 2,
        player.height / 2 + player.y - screenSize.y / 2
    );

    love.graphics.setColor(1, 1, 0);

    printLn('FPS: ' + love.timer.getFPS());
    printLn(`Position: [${Math.floor(player.x)}, ${Math.floor(player.y)}]`);
    printLn('Score: ' + player.score);

    if (player.isJump) {
        printLn('Move jump: ' + Math.floor(player.jumpGravity * -1));
        printLn('Player is jumping');
    } else {
        printLn('Player is in ground');
    }

    if (player.isSlipping) {
        printLn('Player is sliping');
    }

    printLn(`Moving: [${Math.ceil(moving.x)}, ${Math.ceil(moving.y)}]`);
};
