import DynamicEntity from '@/dynamic/entities/DynamicEntity';
import { Animator, Clip, clip } from '@/graphics/animator';
import { SpriteSheet } from '@/graphics/spritesheet';

const CHARACTER = 'character_green_';
/** Height of the art above the feet, inside its square frame. */
const ART_HEIGHT = 97;
/** Slower than this, the player looks still. */
const WALK_SPEED = 20;
/** Faster than this, more than walking can reach, the player runs. */
const RUN_SPEED = 370;
/** How far the running character leans forward, in radians. */
const RUN_LEAN = 0.15;

const clips: Record<string, Clip<string>> = {
    idle: clip(['idle'], 1),
    walk: clip(['walk_a', 'walk_b'], 0.12),
    run: clip(['walk_a', 'walk_b'], 0.07),
    jump: clip(['jump'], 1),
    climb: clip(['climb_a', 'climb_b'], 0.15),
    duck: clip(['duck'], 1),
    hit: clip(['hit'], 1),
};

/** Name of the clip that shows what the player is doing. */
export function playerClip(entity: DynamicEntity): string {
    if (entity.hurtTime > 0) {
        return 'hit';
    }

    if (entity.isClimbing) {
        return 'climb';
    }

    if (entity.isJump || !entity.isGround) {
        return 'jump';
    }

    if (entity.isDucking) {
        return 'duck';
    }

    const speed = Math.abs(entity.velocity.x);

    if (speed > RUN_SPEED) {
        return 'run';
    }

    return speed > WALK_SPEED ? 'walk' : 'idle';
}

export class PlayerSprite {
    private readonly animator = new Animator(clips, 'idle');

    constructor(private readonly sheet: SpriteSheet) {}

    update(dt: number, entity: DynamicEntity) {
        this.animator.play(playerClip(entity));

        // Hanging still on a ladder, the climb does not go on.
        if (!entity.isClimbing || entity.velocity.y != 0) {
            this.animator.update(dt);
        }
    }

    /** The feet of the art rest on the bottom of the hitbox. */
    draw(entity: DynamicEntity) {
        const name = CHARACTER + this.animator.value;
        const frame = this.sheet.frame(name);
        const scale = entity.height / ART_HEIGHT;

        love.graphics.setColor(1, 1, 1);
        love.graphics.draw(
            this.sheet.image,
            this.sheet.quad(name),
            entity.x + entity.width / 2,
            entity.bottom,
            playerClip(entity) == 'run' ? entity.facing * RUN_LEAN : 0,
            entity.facing * scale,
            scale,
            (frame.width - 1) / 2,
            frame.height - 1
        );
    }
}
