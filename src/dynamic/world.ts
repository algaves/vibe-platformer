import { CollisionSystem, isOverloadRect, Vector2 } from '@/collision';
import { GridCollision } from '@/broadphase/grid';
import { Enemy } from '@/dynamic/enemies';
import DynamicEntity from '@/dynamic/entities/DynamicEntity';
import { Interaction } from '@/dynamic/interaction';
import { Level } from '@/dynamic/level';
import { MovingPlatform, movePlatforms } from '@/dynamic/platforms';
import { Tile } from '@/dynamic/tile';
import { tileType } from '@/dynamic/tiles';
import {
    MAX_DT,
    processEntityFromWorld,
    readInputControl,
    respawn,
} from '@/dynamic/update';
import { Ball, Sword, Thrower } from '@/dynamic/weapons';
import { rangeAxis2D } from '@utils/generator';

/** Everything in a level being played. */
export class World {
    public player: DynamicEntity;
    /** Tiles still in the game, moving platforms included. */
    public readonly tiles: Tile[] = [];
    public readonly system: CollisionSystem<Tile> = new GridCollision<Tile>();
    public readonly platforms: MovingPlatform[];
    public readonly coins: number;
    public enemies: Enemy[];
    public readonly interaction: Interaction;
    public readonly sword = new Sword();
    public balls: Ball[] = [];
    /** Blocks broken on this frame. */
    public broken: Tile[] = [];
    private readonly thrower = new Thrower();

    constructor(public readonly level: Level) {
        const { width, height, tileSize } = level;
        const objects = level.objects || [];

        this.player = new DynamicEntity(
            new Vector2(level.spawn.x, level.spawn.y),
            new Vector2(24, 48),
            [1, 1 / 2, 0]
        );
        this.coins = level.tiles.filter(
            (id) => id > 0 && tileType(id).collectible
        ).length;

        rangeAxis2D(width, height).forEach((v, i) => {
            const id = level.tiles[i];

            if (id > 0) {
                const tile = new Tile(
                    new Vector2(v[0] * tileSize, v[1] * tileSize),
                    new Vector2(tileSize, tileSize),
                    id,
                    tileType(id).color
                );

                tile.gid = level.art?.[i];
                this.tiles.push(tile);
            }
        });

        this.platforms = level.platforms.map(
            (path) => new MovingPlatform(path)
        );
        this.platforms.forEach((platform) => this.tiles.push(platform));
        this.tiles.forEach((item) => this.system.add(item));

        this.enemies = objects
            .filter((object) => object.kind == 'enemy')
            .map(
                (object) =>
                    new Enemy(
                        object.name as string,
                        object.x,
                        object.y,
                        tileSize
                    )
            );
        this.interaction = new Interaction(objects, this.system, tileSize);
    }

    attack() {
        this.sword.swing();
    }

    throwBall() {
        const ball = this.thrower.throw(this.player);

        if (ball) {
            this.balls.push(ball);
        }
    }

    interact() {
        this.interaction.use(this.player);
    }

    private breakBlock(tile: Tile) {
        const index = this.tiles.indexOf(tile);

        if (index > -1) {
            this.tiles.splice(index, 1);
            this.system.remove(tile);
            this.broken.push(tile);
        }
    }

    update(frameTime: number, input = readInputControl()) {
        const dt = Math.min(frameTime, MAX_DT);

        this.broken = [];
        movePlatforms(dt, this.platforms, this.player, this.system, this.level);
        this.player = processEntityFromWorld(
            dt,
            this.player,
            input,
            this.system,
            this.level,
            this.tiles
        );

        if (this.player.broken) {
            this.broken.push(this.player.broken as Tile);
        }

        this.interaction.update(this.player);
        this.sword.update(dt);
        this.thrower.update(dt);
        this.updateSword();
        this.updateBalls(dt);
        this.updateEnemies(dt);
    }

    private updateSword() {
        if (!this.sword.active) {
            return;
        }

        const hitbox = this.sword.hitbox(this.player);

        this.enemies.forEach((enemy) => {
            if (enemy.alive && isOverloadRect(hitbox, enemy)) {
                enemy.defeat();
            }
        });

        this.system.items
            .filter(
                (item) =>
                    tileType(item.id).breakable && isOverloadRect(hitbox, item)
            )
            .forEach((item) => this.breakBlock(item));
    }

    private updateBalls(dt: number) {
        this.balls = this.balls.filter((ball) => {
            ball.update(dt);

            const enemy = this.enemies.find(
                (item) => item.alive && isOverloadRect(ball, item)
            );

            if (enemy) {
                enemy.defeat();
                return false;
            }

            const wall = this.system.items.find((item) => {
                const { response } = tileType(item.id);

                return (
                    (response == 'slide' || response == 'oneWay') &&
                    isOverloadRect(ball, item)
                );
            });

            if (wall) {
                if (tileType(wall.id).breakable) {
                    this.breakBlock(wall);
                }

                return false;
            }

            return !ball.expired;
        });
    }

    private updateEnemies(dt: number) {
        this.enemies.forEach((enemy) => {
            enemy.update(dt, this.system.items);

            if (enemy.alive && isOverloadRect(this.player, enemy)) {
                respawn(this.player, this.level);
            }
        });
        this.enemies = this.enemies.filter((enemy) => !enemy.gone);
    }
}
