import { CollisionSystem, isOverloadRect, Vector2 } from '@/collision';
import DynamicEntity from '@/dynamic/entities/DynamicEntity';
import { Level } from '@/dynamic/level';
import { Tile } from '@/dynamic/tile';
import { tileType } from '@/dynamic/tiles';
import { MAX_DT, respawn } from '@/dynamic/update';
import RGB from '@/types/color';

export const PLATFORM_ID = 13;

export interface PlatformDefinition {
    /** Both ends of the path, in pixels. */
    readonly from: Vector2;
    readonly to: Vector2;
    readonly size: Vector2;
    /** Pixels per second. */
    readonly speed: number;
}

/** A solid tile going back and forth along a straight path. */
export class MovingPlatform extends Tile {
    private travelled = 0;
    private heading = 1;

    constructor(
        private readonly path: PlatformDefinition,
        color: RGB = tileType(PLATFORM_ID).color
    ) {
        super(path.from, path.size, PLATFORM_ID, color);
    }

    /** Moves the platform and returns how far it went. */
    advance(dt: number): Vector2 {
        const { from, to, speed } = this.path;
        const span = to.sub(from);
        const length = Math.sqrt(span.x * span.x + span.y * span.y);

        this.travelled += this.heading * speed * dt;

        if (this.travelled >= length) {
            this.travelled = length;
            this.heading = -1;
        } else if (this.travelled <= 0) {
            this.travelled = 0;
            this.heading = 1;
        }

        const share = this.travelled / length;
        const x = from.x + span.x * share;
        const y = from.y + span.y * share;
        const delta = new Vector2(x - this.x, y - this.y);

        this.x = x;
        this.y = y;

        return delta;
    }
}

/** Moves every platform, carrying or pushing the player. Call before the player. */
export function movePlatforms(
    frameTime: number,
    platforms: MovingPlatform[],
    entity: DynamicEntity,
    system: CollisionSystem<Tile>,
    level: Level
) {
    const dt = Math.min(frameTime, MAX_DT);

    for (const platform of platforms) {
        const delta = platform.advance(dt);
        system.update(platform);

        if (entity.riding == platform) {
            // Sideways through the system, so walls still stop the rider.
            const [position] = system.move(
                new Vector2(delta.x, 0),
                entity,
                <T>(_: T, other: T) =>
                    other == (platform as unknown)
                        ? 'cross'
                        : tileType((other as Tile).id).response
            );
            entity.position.assign(position);
            entity.bottom = platform.top;
        } else if (isOverloadRect(entity, platform)) {
            if (delta.x > 0) {
                entity.left = platform.right;
            } else if (delta.x < 0) {
                entity.right = platform.left;
            } else if (delta.y > 0) {
                entity.top = platform.bottom;
            } else {
                entity.bottom = platform.top;
            }
        } else {
            continue;
        }

        const crushed = system.items.some(
            (item) =>
                item != platform &&
                tileType(item.id).response == 'slide' &&
                isOverloadRect(entity, item)
        );

        if (crushed) {
            respawn(entity, level);
        }
    }
}
