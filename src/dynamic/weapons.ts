import { Rect, Vector2 } from '@/collision';
import DynamicEntity from '@/dynamic/entities/DynamicEntity';
import RGB from '@/types/color';

/* The sword: seconds of a swing, between swings, and how far it reaches. */
const SWING_TIME = 0.2;
const SWING_COOLDOWN = 0.3;
const SWORD_REACH = 30;

/* Thrown balls, in pixels and seconds. */
const BALL_SIZE = 10;
const BALL_SPEED = 420;
const BALL_LIFT = 250;
const BALL_GRAVITY = 1200;
const BALL_LIFE = 2;
const BALL_COOLDOWN = 0.35;

export const ballColors: RGB[] = [
    [1, 0.3, 0.3],
    [0.3, 0.8, 1],
    [0.5, 1, 0.3],
    [1, 0.85, 0.2],
    [0.8, 0.4, 1],
];

export class Sword {
    private time = 0;
    private cooldown = 0;

    /** Starts a swing, unless the last one is too recent. */
    swing(): boolean {
        if (this.cooldown > 0) {
            return false;
        }

        this.time = SWING_TIME;
        this.cooldown = SWING_COOLDOWN;

        return true;
    }

    update(dt: number) {
        this.time = Math.max(0, this.time - dt);
        this.cooldown = Math.max(0, this.cooldown - dt);
    }

    get active(): boolean {
        return this.time > 0;
    }

    /** From 0 to 1 along the swing. */
    get progress(): number {
        return 1 - this.time / SWING_TIME;
    }

    /** In front of the player, ending above its feet. */
    hitbox(entity: DynamicEntity): Rect {
        const x = entity.facing > 0 ? entity.right : entity.left - SWORD_REACH;

        return new Rect(
            new Vector2(x, entity.top),
            new Vector2(SWORD_REACH, entity.height - 4)
        );
    }
}

export class Ball extends Rect {
    public readonly velocity: Vector2;
    private age = 0;

    constructor(
        position: Vector2,
        velocity: Vector2,
        public readonly color: RGB
    ) {
        super(position, new Vector2(BALL_SIZE, BALL_SIZE));
        this.velocity = velocity;
    }

    get expired(): boolean {
        return this.age >= BALL_LIFE;
    }

    update(dt: number) {
        this.age += dt;
        // The exact arc, so that it does not depend on the frame rate.
        this.x += this.velocity.x * dt;
        this.y += this.velocity.y * dt + (BALL_GRAVITY * dt * dt) / 2;
        this.velocity.y += BALL_GRAVITY * dt;
    }
}

/** Throws balls of changing colours. */
export class Thrower {
    private cooldown = 0;
    private thrown = 0;

    update(dt: number) {
        this.cooldown = Math.max(0, this.cooldown - dt);
    }

    throw(entity: DynamicEntity): Ball | undefined {
        if (this.cooldown > 0) {
            return undefined;
        }

        this.cooldown = BALL_COOLDOWN;

        const color = ballColors[this.thrown++ % ballColors.length];
        const x = entity.x + (entity.width - BALL_SIZE) / 2;

        return new Ball(
            new Vector2(x, entity.y + 12),
            new Vector2(entity.facing * BALL_SPEED, -BALL_LIFT),
            color
        );
    }
}
