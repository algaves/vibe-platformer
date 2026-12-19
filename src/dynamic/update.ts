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
/** Reaches about six tiles. */
const BOUNCE_SPEED = 850;
const WALL_SLIDE_SPEED = 80;
const WALL_KICK_SPEED = 300;
/** Short enough to reach the other wall of a two-tile chimney. */
const WALL_KICK_TIME = 0.12;
/** How long after leaving a wall a jump still counts. */
const WALL_GRACE_TIME = 0.1;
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

function respawn(entity: DynamicEntity, level: Level) {
    entity.position.assign(level.spawn);
    entity.velocity.assign(new Vector2());
    entity.surface = undefined;
    entity.wallTime = 0;
    entity.kickTime = 0;
    entity.isJump = false;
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
        respawn(entity, level);
    }

    const pressed = input.jumping && !entity.jumpHeld;
    entity.jumpHeld = input.jumping;
    entity.wallTime = Math.max(0, entity.wallTime - dt);
    entity.kickTime = Math.max(0, entity.kickTime - dt);

    if (entity.kickTime == 0) {
        velocity.x = approach(
            velocity.x,
            input.direction * RUN_SPEED,
            entity.surface?.damping || RUN_DAMPING,
            dt
        );

        if (input.direction == 0 && Math.abs(velocity.x) < 1) {
            velocity.x = 0;
        }
    }

    if (!input.jumping) {
        entity.isJump = false;
    } else if (entity.isGround) {
        entity.isJump = true;
    } else if (pressed && entity.wallTime > 0) {
        velocity.x = -entity.wallSide * WALL_KICK_SPEED;
        velocity.y = 0;
        entity.isJump = true;
        entity.isSlipping = false;
        entity.kickTime = WALL_KICK_TIME;
        entity.wallTime = 0;
    }

    const previousFall = velocity.y;

    if (entity.isJump) {
        const boostLeft = (velocity.y + JUMP_SPEED) / JUMP_ACCELERATION;

        if (boostLeft > dt) {
            velocity.y -= JUMP_ACCELERATION * dt;
        } else {
            // The boost ends inside this frame; gravity takes the rest of it.
            velocity.y = -JUMP_SPEED + GRAVITY * (dt - boostLeft);
            entity.isJump = false;
        }
    } else {
        velocity.y = Math.min(
            velocity.y + GRAVITY * dt,
            entity.isSlipping ? WALL_SLIDE_SPEED : MAX_FALL_SPEED
        );
    }

    // Averaging both speeds keeps the jump height independent of `dt`.
    const move = new Vector2(
        (velocity.x + (entity.surface?.push || 0)) * dt,
        ((previousFall + velocity.y) / 2) * dt
    );

    const [movePlayer, collisions] = worldCollisionSystem.move(
        move,
        entity,
        <T>(a: T, b: T) => {
            const { response } = tileType((b as Tile).id);

            // Holding down drops through one-way platforms.
            return response == 'oneWay' && input.scratch ? 'cross' : response;
        }
    );

    entity.isGround = false;
    entity.isSlipping = false;
    entity.surface = undefined;
    let wall = 0;
    let dead = false;

    collisions.forEach((collision) => {
        const item = collision.other;
        const type = tileType(item.id);
        const side = collision.collisionItem;

        if (type.collectible) {
            const index = tiles.indexOf(item);

            if (index > -1) {
                tiles.splice(index, 1);
                worldCollisionSystem.remove(item);
                entity.score++;
            }
        } else if (type.hazard) {
            dead = true;
        } else if (collision.overlaps) {
            // Passed through: `cross`, or a one-way platform from below.
            return;
        } else if (side == DirectionRect.bottom && type.trampoline) {
            entity.isJump = false;
            velocity.y = -BOUNCE_SPEED;
        } else if (side == DirectionRect.bottom) {
            entity.isGround = true;
            entity.surface = type;
            velocity.y = 0;
        } else if (side == DirectionRect.top) {
            entity.isJump = false;
            velocity.y = 0;
        } else {
            velocity.x = 0;

            if (type.wallSlide) {
                wall = side == DirectionRect.right ? 1 : -1;
            }
        }
    });

    if (wall != 0 && !entity.isGround) {
        entity.wallSide = wall;
        entity.wallTime = WALL_GRACE_TIME;
        entity.isSlipping = input.direction == wall;
    }

    entity.position = movePlayer;

    if (dead) {
        respawn(entity, level);
    }

    return entity;
}
