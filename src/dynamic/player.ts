import DynamicEntity from '@/dynamic/entities/DynamicEntity';
import { Animator, Clip, clip } from '@/graphics/animator';
import { SpriteSheet } from '@/graphics/spritesheet';

/** Height of the standing figure above its feet, inside its square frame. */
const ART_HEIGHT = 55;
/** Slower than this, the player looks still. */
const WALK_SPEED = 20;
/** Faster than this, more than walking can reach, the player runs. */
const RUN_SPEED = 370;

/** Names of the frames `name_first` to `name_last` of the spritesheet. */
const frames = (name: string, first: number, last: number) => {
    const names: string[] = [];

    for (let i = first; i <= last; i++) {
        names.push(name + '_' + i);
    }

    return names;
};

const clips: Record<string, Clip<string>> = {
    idle: clip(frames('stance', 0, 3), 0.2),
    walk: clip(frames('walk', 0, 7), 0.09),
    run: clip(frames('run', 0, 7), 0.07),
    jump: clip(['jump_1'], 1),
    fall: clip(['jump_4'], 1),
    climb: clip(frames('ascend', 0, 7), 0.08),
    duck: clip(['duck_1'], 1),
    hit: clip(['hit_0'], 1),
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
        const name = playerClip(entity);

        // The art has a rising and a falling pose.
        this.animator.play(
            name == 'jump' && entity.velocity.y > 0 ? 'fall' : name
        );

        // Hanging still on a ladder, the climb does not go on.
        if (!entity.isClimbing || entity.velocity.y != 0) {
            this.animator.update(dt);
        }
    }

    /** The feet of the art rest on the bottom of the hitbox. */
    draw(entity: DynamicEntity) {
        const name = this.animator.value;
        const frame = this.sheet.frame(name);
        const scale = entity.height / ART_HEIGHT;

        love.graphics.setColor(1, 1, 1);
        love.graphics.draw(
            this.sheet.image,
            this.sheet.quad(name),
            entity.x + entity.width / 2,
            entity.bottom,
            0,
            entity.facing * scale,
            scale,
            (frame.width - 1) / 2,
            frame.height - 1
        );
    }
}
