import { CollisionSystem, DirectionRect, Vector2 } from '@/collision';
import { Level } from '@/dynamic/level';
import { Tile } from '@/dynamic/tile';
import { tileType } from '@/dynamic/tiles';
import DynamicEntity from '@/dynamic/entities/DynamicEntity';
import PrimitiveVector2 from '@/types/vector2';

interface Input {
    readonly id: number;
    readonly direction: number;
    readonly jumping: boolean;
    readonly running: boolean;
    readonly scratch: boolean;
}

export function readInputControl(): Input {
    let direction = 0;
    let jumping = false;
    let running = false;
    let scratch = false;

    if (love.keyboard.isDown('left', 'a')) {
        direction = -1;
    } else if (love.keyboard.isDown('right', 'd')) {
        direction = 1;
    }

    if (love.keyboard.isDown('up', 'w', 'space')) {
        jumping = true;
    } else if (love.keyboard.isDown('down', 's')) {
        scratch = true;
    }

    if (love.keyboard.isDown('lshift', 'z')) {
        running = true;
    }

    return {
        id: 0,
        direction: direction,
        jumping: jumping,
        running: running,
        scratch: scratch,
    };
}

export function controlEntity(
    dt: number = 1,
    speed: number = 1,
    directionEnabled: PrimitiveVector2 = [1, 1]
): Vector2 {
    const move = new Vector2();
    const deltaSpeed = speed * dt;

    if (directionEnabled[0] != 0) {
        if (love.keyboard.isDown('left', 'a')) {
            move.x -= deltaSpeed;
        } else if (love.keyboard.isDown('right', 'd')) {
            move.x += deltaSpeed;
        }
    }

    if (directionEnabled[1] != 0) {
        if (love.keyboard.isDown('up', 'w')) {
            move.y -= deltaSpeed;
        }
    }

    return move;
}

export function updateEntity(
    dt: number = 1,
    speed: number = 1,
    move: Vector2,
    input: Input
): Vector2 {
    const deltaSpeed = speed * dt;

    if (input.direction < 0) {
        move.x -= deltaSpeed;
    } else if (input.direction > 0) {
        move.x += deltaSpeed;
    }

    return move;
}

export function processEntityFromWorld(
    dt: number,
    entity: DynamicEntity,
    move: Vector2,
    input: Input,
    worldCollisionSystem: CollisionSystem<Tile>,
    level: Level,
    tiles: Tile[]
) {
    if (entity.y > level.height * level.tileSize) {
        entity.position.assign(level.spawn);
        entity.jumpGravity = 0;
    }

    move.y += entity.jumpGravity * dt;

    const [movePlayer, collisions] = worldCollisionSystem.move(
        move,
        entity,
        <T>(a: T, b: T) => tileType((b as Tile).id).response
    );

    entity.isGround = false;
    entity.isSlipping = false;

    collisions.forEach((collision) => {
        const item = collision.other;
        const type = tileType(item.id);

        if (type.collectible) {
            const index = tiles.indexOf(item);

            if (index > -1) {
                tiles.splice(index, 1);
                worldCollisionSystem.remove(item);
                entity.score++;
            }

            return;
        } else if (
            type.wallSlide &&
            [DirectionRect.left, DirectionRect.right].includes(
                collision.collisionItem as DirectionRect
            )
        ) {
            entity.jumpGravity *= 0.25;
            entity.isSlipping = true;
            entity.isGround = true;
            entity.isJump = false;
        } else {
            if (collision.collisionItem == DirectionRect.bottom) {
                entity.isGround = true;
                entity.jumpGravity = 0;
            } else if (collision.collisionItem == DirectionRect.top) {
                entity.isJump = false;
                entity.jumpGravity = 0;
            }
        }
    });

    if (input.jumping) {
        if (entity.isGround) {
            entity.isGround = false;
            entity.isJump = true;
        }

        if (entity.isJump && !entity.isSlipping) {
            if (Math.abs(entity.jumpGravity) >= entity.speedJump * 0.075) {
                entity.isJump = false;
            } else {
                entity.jumpGravity -= entity.speedJump * 0.75 * dt;
            }
        }
    } else {
        entity.isJump = false;
    }

    if (!entity.isGround) {
        entity.jumpGravity += entity.speedJump * 0.25 * dt;
    }

    entity.position = movePlayer;

    return entity;
}
