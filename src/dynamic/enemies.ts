import { isOverloadRect, Rect, Vector2 } from '@/collision';
import { Tile } from '@/dynamic/tile';
import { tileType } from '@/dynamic/tiles';
import { Animator, clip } from '@/graphics/animator';

export interface EnemyType {
    readonly width: number;
    readonly height: number;
    /** Pixels per second. */
    readonly speed: number;
    /** Frames of the enemies sheet. */
    readonly frames: string[];
    readonly defeated: string;
    /** Ignores the ground and stays near where it started. */
    readonly flies?: boolean;
}

export const enemyTypes: Record<string, EnemyType> = {
    slime: {
        width: 24,
        height: 18,
        speed: 50,
        frames: ['slime_normal_walk_a', 'slime_normal_walk_b'],
        defeated: 'slime_normal_flat',
    },
    snail: {
        width: 26,
        height: 20,
        speed: 25,
        frames: ['snail_walk_a', 'snail_walk_b'],
        defeated: 'snail_shell',
    },
    fly: {
        width: 22,
        height: 22,
        speed: 80,
        frames: ['fly_a', 'fly_b'],
        defeated: 'fly_rest',
        flies: true,
    },
};

/** How far a flier goes from where it started. */
const FLIGHT_RANGE = 90;
/** Seconds a defeated enemy stays on screen. */
const DEFEATED_TIME = 0.6;

/** Patrols sideways, turning at walls and, if it walks, at ledges. */
export class Enemy extends Rect {
    public heading = -1;
    public alive = true;
    private remaining = DEFEATED_TIME;
    private readonly home: number;
    private readonly animator: Animator<string>;

    /** Stands on the bottom of the cell at `cellX`, `cellY` (pixels). */
    constructor(
        public readonly kind: string,
        cellX: number,
        cellY: number,
        tileSize: number
    ) {
        super(
            new Vector2(
                cellX + (tileSize - enemyTypes[kind].width) / 2,
                cellY + tileSize - enemyTypes[kind].height
            ),
            new Vector2(enemyTypes[kind].width, enemyTypes[kind].height)
        );

        this.home = this.x;
        this.animator = new Animator(
            { walk: clip(enemyTypes[kind].frames, 0.2) },
            'walk'
        );
    }

    get frame(): string {
        return this.alive
            ? this.animator.value
            : enemyTypes[this.kind].defeated;
    }

    /** Defeated long enough to be removed. */
    get gone(): boolean {
        return !this.alive && this.remaining <= 0;
    }

    defeat() {
        this.alive = false;
    }

    update(dt: number, items: Tile[]) {
        if (!this.alive) {
            this.remaining -= dt;
            return;
        }

        const { speed, flies } = enemyTypes[this.kind];
        const next = this.x + this.heading * speed * dt;
        const body = new Rect(new Vector2(next, this.y), this.size);
        const foot = new Rect(
            new Vector2(
                this.heading > 0 ? next + this.width : next - 1,
                this.bottom
            ),
            new Vector2(1, 1)
        );
        let blocked = false;
        let grounded = false;

        for (const item of items) {
            const { response } = tileType(item.id);
            const solid = response == 'slide' || response == 'touch';

            if (solid && isOverloadRect(body, item)) {
                blocked = true;
            }

            if (
                (response == 'slide' || response == 'oneWay') &&
                isOverloadRect(foot, item)
            ) {
                grounded = true;
            }
        }

        const tooFar =
            flies && (next - this.home) * this.heading > FLIGHT_RANGE;

        if (blocked || tooFar || (!flies && !grounded)) {
            this.heading = -this.heading;
        } else {
            this.x = next;
        }

        this.animator.update(dt);
    }
}
