import { CollisionSystem, DirectionRect, Vector2 } from '@/collision';
import { Level } from '@/dynamic/level';
import { Tile } from '@/dynamic/tile';
import { tileType } from '@/dynamic/tiles';
import DynamicEntity from '@/dynamic/entities/DynamicEntity';

interface Input {
    readonly id: number;
    readonly direction: number;
    readonly jumping: boolean;
    readonly running: boolean;
    readonly scratch: boolean;
}

/* Speeds are in pixels per second, accelerations in pixels per second squared. */
const RUN_SPEED = 1000 / 3;
/** Share of the gap to the target speed that remains after 1/60 s. */
const RUN_DAMPING = 0.7;
const GRAVITY = 2000;
/** Net upward acceleration while the jump is boosting. */
const JUMP_ACCELERATION = 4000;
const JUMP_SPEED = 600;
/** Keeps one step shorter than a tile, so nothing is skipped over. */
const MAX_FALL_SPEED = 800;
const WALL_SLIDE_SPEED = 400 / 9;
const WALL_DAMPING = 0.25;
/** Longer frames are slowed down instead of simulated in one big step. */
const MAX_DT = 1 / 30;

/** Moves `value` towards `target`, the same amount per second at any frame rate. */
function approach(
    value: number,
    target: number,
    damping: number,
    dt: number
): number {
    return target + (value - target) * Math.pow(damping, 60 * dt);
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

export function processEntityFromWorld(
    frameTime: number,
    entity: DynamicEntity,
    input: Input,
    worldCollisionSystem: CollisionSystem<Tile>,
    level: Level,
    tiles: Tile[]
) {
    const dt = Math.min(frameTime, MAX_DT);
    const velocity = entity.velocity;

    if (entity.y > level.height * level.tileSize) {
        entity.position.assign(level.spawn);
        velocity.assign(new Vector2());
    }

    velocity.x = approach(
        velocity.x,
        input.direction * RUN_SPEED,
        RUN_DAMPING,
        dt
    );

    if (input.direction == 0 && Math.abs(velocity.x) < 1) {
        velocity.x = 0;
    }

    if (!input.jumping) {
        entity.isJump = false;
    } else if (entity.isGround) {
        entity.isJump = true;
    }

    const previousFall = velocity.y;

    if (entity.isJump && !entity.isSlipping) {
        const boostLeft = (velocity.y + JUMP_SPEED) / JUMP_ACCELERATION;

        if (boostLeft > dt) {
            velocity.y -= JUMP_ACCELERATION * dt;
        } else {
            // The boost ends inside this frame; gravity takes the rest of it.
            velocity.y = -JUMP_SPEED + GRAVITY * (dt - boostLeft);
            entity.isJump = false;
        }
    } else if (entity.isSlipping) {
        const target = input.jumping ? WALL_SLIDE_SPEED : 0;
        velocity.y = approach(velocity.y, target, WALL_DAMPING, dt);
    } else {
        velocity.y = Math.min(velocity.y + GRAVITY * dt, MAX_FALL_SPEED);
    }

    // Averaging both speeds keeps the jump height independent of `dt`.
    const move = new Vector2(
        velocity.x * dt,
        ((previousFall + velocity.y) / 2) * dt
    );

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
            entity.isSlipping = true;
            entity.isGround = true;
            entity.isJump = false;
        } else {
            if (collision.collisionItem == DirectionRect.bottom) {
                entity.isGround = true;
                velocity.y = 0;
            } else if (collision.collisionItem == DirectionRect.top) {
                entity.isJump = false;
                velocity.y = 0;
            }
        }
    });

    entity.position = movePlayer;

    return entity;
}
