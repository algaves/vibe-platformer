import { CollisionSystem, DirectionRect, Vector2 } from '@/collision';
import { Level } from '@/dynamic/level';
import { Tile } from '@/dynamic/tile';
import { tileType } from '@/dynamic/tiles';
import DynamicEntity from '@/dynamic/entities/DynamicEntity';
import { isPadDown, padAxis } from '@utils/gamepad';

interface Input {
    readonly id: number;
    readonly direction: number;
    readonly jumping: boolean;
    readonly running: boolean;
    readonly scratch: boolean;
    /** Up (-1) or down (1) on a ladder. */
    readonly climb?: number;
    /** The jump key that is not also up, so it works on ladders. */
    readonly hop?: boolean;
}

/* Speeds are in pixels per second, accelerations in pixels per second squared. */
const RUN_SPEED = 1000 / 3;
/** While the run key is held. */
const SPRINT_SPEED = 480;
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
const CLIMB_SPEED = 150;
/* Water: run speed share, sink and swim speeds, and drag per 1/60 s. */
const WATER_RUN = 0.6;
const SINK_SPEED = 100;
const SWIM_SPEED = 150;
const WATER_DAMPING = 0.9;
const WALL_SLIDE_SPEED = 80;
const WALL_KICK_SPEED = 300;
/** Short enough to reach the other wall of a two-tile chimney. */
const WALL_KICK_TIME = 0.12;
/** How long after leaving a wall a jump still counts. */
const WALL_GRACE_TIME = 0.1;
const HURT_TIME = 0.4;
/** Longer frames are slowed down instead of simulated in one big step. */
export const MAX_DT = 1 / 30;

/** Moves `value` towards `target`, the same amount per second at any frame rate. */
function approach(
    value: number,
    target: number,
    damping: number,
    dt: number
): number {
    return target + (value - target) * Math.pow(damping, 60 * dt);
}

/** Keyboard and gamepads together. */
export function readInputControl(): Input {
    let direction = 0;
    let running = false;

    const stickX = padAxis('leftx');
    const stickY = padAxis('lefty');
    const up =
        love.keyboard.isDown('up', 'w') || isPadDown('dpup') || stickY < 0;
    const down =
        love.keyboard.isDown('down', 's') || isPadDown('dpdown') || stickY > 0;
    const hop = love.keyboard.isDown('space') || isPadDown('a');
    // On the gamepad only `A` jumps; up is for ladders.
    const jumping = love.keyboard.isDown('up', 'w') || hop;
    const scratch = down && !jumping;

    if (
        love.keyboard.isDown('left', 'a') ||
        isPadDown('dpleft') ||
        stickX < 0
    ) {
        direction = -1;
    } else if (
        love.keyboard.isDown('right', 'd') ||
        isPadDown('dpright') ||
        stickX > 0
    ) {
        direction = 1;
    }

    if (love.keyboard.isDown('lshift', 'z') || isPadDown('x')) {
        running = true;
    }

    return {
        id: 0,
        direction: direction,
        jumping: jumping,
        running: running,
        scratch: scratch,
        climb: up ? -1 : scratch ? 1 : 0,
        hop: hop,
    };
}

export function respawn(entity: DynamicEntity, level: Level) {
    entity.position.assign(level.spawn);
    entity.velocity.assign(new Vector2());
    entity.surface = undefined;
    entity.riding = undefined;
    entity.bounced = undefined;
    entity.broken = undefined;
    entity.wallTime = 0;
    entity.kickTime = 0;
    entity.isJump = false;
    entity.inWater = false;
    entity.onLadder = false;
    entity.isClimbing = false;
    entity.isDucking = false;
    entity.hurtTime = HURT_TIME;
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

    entity.hurtTime = Math.max(0, entity.hurtTime - dt);

    if (entity.y > level.height * level.tileSize) {
        respawn(entity, level);
    }

    // On a ladder `up` climbs, so only the other jump key jumps.
    const jumping = entity.onLadder ? !!input.hop : input.jumping;
    const pressed = jumping && !entity.jumpHeld;
    entity.jumpHeld = jumping;
    entity.wallTime = Math.max(0, entity.wallTime - dt);
    entity.kickTime = Math.max(0, entity.kickTime - dt);

    if (entity.kickTime == 0) {
        velocity.x = approach(
            velocity.x,
            input.direction *
                (input.running ? SPRINT_SPEED : RUN_SPEED) *
                (entity.inWater ? WATER_RUN : 1),
            entity.surface?.damping || RUN_DAMPING,
            dt
        );

        if (input.direction == 0 && Math.abs(velocity.x) < 1) {
            velocity.x = 0;
        }
    }

    const climb = entity.onLadder ? input.climb || 0 : 0;
    entity.isClimbing =
        entity.onLadder && !pressed && (entity.isClimbing || climb != 0);

    if (entity.onLadder && pressed) {
        entity.isJump = true;
        velocity.y = 0;
    } else if (!jumping || entity.inWater || entity.isClimbing) {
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

    if (entity.isClimbing) {
        velocity.y = climb * CLIMB_SPEED;
    }

    const previousFall = velocity.y;

    if (entity.isClimbing) {
        // Gravity does not apply while holding the ladder.
    } else if (entity.isJump) {
        const boostLeft = (velocity.y + JUMP_SPEED) / JUMP_ACCELERATION;

        if (boostLeft > dt) {
            velocity.y -= JUMP_ACCELERATION * dt;
        } else {
            // The boost ends inside this frame; gravity takes the rest of it.
            velocity.y = -JUMP_SPEED + GRAVITY * (dt - boostLeft);
            entity.isJump = false;
        }
    } else if (entity.inWater) {
        const target = jumping ? -SWIM_SPEED : SINK_SPEED;
        velocity.y = approach(velocity.y, target, WATER_DAMPING, dt);
    } else {
        velocity.y = Math.min(
            velocity.y + GRAVITY * dt,
            entity.isSlipping ? WALL_SLIDE_SPEED : MAX_FALL_SPEED
        );
    }

    // Before colliding, which stops a player pushing against a wall.
    if (velocity.x != 0) {
        entity.facing = velocity.x > 0 ? 1 : -1;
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
    const wasInWater = entity.inWater;
    entity.inWater = false;
    entity.onLadder = false;
    entity.surface = undefined;
    entity.riding = undefined;
    entity.bounced = undefined;
    entity.broken = undefined;
    let wall = 0;
    let dead = false;

    collisions.forEach((collision) => {
        const item = collision.other;
        const type = tileType(item.id);
        const side = collision.collisionItem;

        const broken = type.breakable && side == DirectionRect.top;

        if (type.collectible || broken) {
            const index = tiles.indexOf(item);

            if (index > -1) {
                tiles.splice(index, 1);
                worldCollisionSystem.remove(item);

                if (broken) {
                    entity.broken = item;
                    entity.isJump = false;
                    velocity.y = 0;
                } else {
                    entity.score++;
                }
            }
        } else if (type.zone == 'water') {
            entity.inWater = true;
        } else if (type.zone == 'ladder') {
            entity.onLadder = true;
        } else if (type.hazard) {
            dead = true;
        } else if (collision.overlaps) {
            // Passed through: `cross`, or a one-way platform from below.
            return;
        } else if (side == DirectionRect.bottom && type.trampoline) {
            entity.isJump = false;
            velocity.y = -BOUNCE_SPEED;
            entity.bounced = item;
        } else if (side == DirectionRect.bottom) {
            entity.isGround = true;
            entity.surface = type;
            entity.riding = item;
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

    // Swimming out of the water turns into a jump, enough to reach a ledge.
    if (wasInWater && !entity.inWater && jumping && velocity.y < 0) {
        entity.isJump = true;
    }

    entity.position = movePlayer;
    entity.isDucking = input.scratch && entity.isGround;

    if (dead) {
        respawn(entity, level);
    }

    return entity;
}
