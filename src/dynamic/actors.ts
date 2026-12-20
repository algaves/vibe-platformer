import type { Image } from 'love.graphics';
import { Enemy } from '@/dynamic/enemies';
import { Thing } from '@/dynamic/interaction';
import { World } from '@/dynamic/world';
import { SpriteSheet } from '@/graphics/spritesheet';

/** Side of an enemy frame in the world. */
const ENEMY_SIZE = 32;
/* The sword image: its side, where it is held, and its size in the world. */
const SWORD_IMAGE = 70;
const SWORD_GRIP = 60;
const SWORD_SCALE = 0.65;
/* Angle from upright where a swing starts and ends, in radians. */
const SWING_FROM = -0.6;
const SWING_TO = 2.2;

/** Draws what is in a world besides its tiles and its player. */
export class Actors {
    constructor(
        private readonly tiles: SpriteSheet,
        private readonly enemies: SpriteSheet,
        private readonly sword: Image,
        private readonly tileSize: number
    ) {}

    /** A frame of the tile sheet in the cell at `x`, `y`. */
    private cell(name: string, x: number, y: number) {
        this.tiles.draw(name, x, y, this.tileSize, this.tileSize);
    }

    private drawThing(thing: Thing) {
        const rows = Math.round(thing.height / this.tileSize);

        if (thing.kind == 'lever') {
            const side = thing.open ? 'right' : 'left';

            this.cell('lever_' + side, thing.x, thing.y);
        } else if (thing.kind == 'sign') {
            this.cell('sign', thing.x, thing.y);
        } else if (thing.kind == 'key' && !thing.open) {
            this.cell('key_' + thing.name, thing.x, thing.y);
        } else if (thing.kind == 'door') {
            const state = thing.open ? 'door_open' : 'door_closed';

            for (let row = 0; row < rows; row++) {
                this.cell(
                    row == 0 && rows > 1 ? state + '_top' : state,
                    thing.x,
                    thing.y + row * this.tileSize
                );
            }
        } else if (thing.kind == 'lock' && !thing.open) {
            for (let row = 0; row < rows; row++) {
                this.cell(
                    'lock_' + thing.name,
                    thing.x,
                    thing.y + row * this.tileSize
                );
            }
        }
    }

    drawThings(world: World) {
        love.graphics.setColor(1, 1, 1);
        world.interaction.things.forEach((thing) => this.drawThing(thing));
    }

    private drawEnemy(enemy: Enemy) {
        const name = enemy.frame;
        const frame = this.enemies.frame(name);
        const scale = ENEMY_SIZE / frame.width;

        // The art faces left.
        love.graphics.draw(
            this.enemies.image,
            this.enemies.quad(name),
            enemy.x + enemy.width / 2,
            enemy.bottom,
            0,
            -enemy.heading * scale,
            scale,
            (frame.width - 1) / 2,
            frame.height - 1
        );
    }

    drawEnemies(world: World) {
        love.graphics.setColor(1, 1, 1);
        world.enemies.forEach((enemy) => this.drawEnemy(enemy));
    }

    drawSword(world: World) {
        const { sword, player } = world;

        if (!sword.active) {
            return;
        }

        const angle = SWING_FROM + (SWING_TO - SWING_FROM) * sword.progress;

        love.graphics.setColor(1, 1, 1);
        love.graphics.draw(
            this.sword,
            player.x + player.width / 2 + player.facing * 10,
            player.y + player.height * 0.65,
            player.facing * angle,
            player.facing * SWORD_SCALE,
            SWORD_SCALE,
            SWORD_IMAGE / 2,
            SWORD_GRIP
        );
    }

    /** Balls glow, so they are drawn without lighting. */
    drawBalls(world: World) {
        world.balls.forEach((ball) => {
            const x = ball.x + ball.width / 2;
            const y = ball.y + ball.height / 2;

            love.graphics.setColor(...ball.color);
            love.graphics.circle('fill', x, y, ball.width / 2 + 1);
            love.graphics.setColor(1, 1, 1, 0.8);
            love.graphics.circle('fill', x - 2, y - 2, 2);
        });
    }
}
