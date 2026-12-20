import { CollisionSystem, isOverloadRect, Rect, Vector2 } from '@/collision';
import { LevelObject } from '@/dynamic/level';
import { Tile } from '@/dynamic/tile';

/** How close to something the player has to be to use it. */
const REACH = 10;

/** A lever, door, sign, key or lock of the level. */
export class Thing extends Rect {
    public readonly kind: string;
    /** The door of a lever or a door, or the colour of a key or lock. */
    public readonly name: string;
    public readonly text: string;
    /** A pulled lever, open door or lock, or collected key. */
    public open = false;
    /** Collision of a closed door or lock. */
    public solid?: Tile;

    constructor(object: LevelObject, tileSize: number) {
        // Levers, signs and keys are points: they fill their cell.
        super(
            new Vector2(object.x, object.y),
            object.width == 0
                ? new Vector2(tileSize, tileSize)
                : new Vector2(object.width, object.height)
        );

        this.kind = object.kind;
        this.name = object.name || '';
        this.text = object.text || '';
    }
}

export class Interaction {
    public readonly things: Thing[];
    /** Colours of the keys carried. */
    public readonly keys: string[] = [];
    /** The sign being read. */
    public reading?: Thing;

    constructor(
        objects: LevelObject[],
        private readonly system: CollisionSystem<Tile>,
        tileSize: number
    ) {
        this.things = objects
            .filter((object) => object.kind != 'enemy')
            .map((object) => {
                const thing = new Thing(object, tileSize);

                if (thing.kind == 'door' || thing.kind == 'lock') {
                    this.close(thing);
                }

                return thing;
            });
    }

    private close(thing: Thing) {
        thing.open = false;
        thing.solid = new Tile(thing.position, thing.size, 1, [1, 1, 1]);
        this.system.add(thing.solid);
    }

    private open(thing: Thing) {
        thing.open = true;

        if (thing.solid) {
            this.system.remove(thing.solid);
            thing.solid = undefined;
        }
    }

    private near(thing: Thing, entity: Rect): boolean {
        const around = new Rect(
            new Vector2(entity.x - REACH, entity.y - REACH),
            new Vector2(entity.width + 2 * REACH, entity.height + 2 * REACH)
        );

        return isOverloadRect(around, thing);
    }

    /** Picks up keys and opens the locks they fit, by contact. */
    update(entity: Rect) {
        for (const thing of this.things) {
            if (
                thing.kind == 'key' &&
                !thing.open &&
                isOverloadRect(entity, thing)
            ) {
                thing.open = true;
                this.keys.push(thing.name);
            } else if (
                thing.kind == 'lock' &&
                !thing.open &&
                this.keys.includes(thing.name) &&
                this.near(thing, entity)
            ) {
                this.open(thing);
            }
        }

        if (this.reading && !this.near(this.reading, entity)) {
            this.reading = undefined;
        }
    }

    /** The action key: pulls a lever or reads a sign within reach. */
    use(entity: Rect) {
        const thing = this.things.find(
            (item) =>
                (item.kind == 'lever' || item.kind == 'sign') &&
                this.near(item, entity)
        );

        if (typeof thing == 'undefined') {
            return;
        }

        if (thing.kind == 'sign') {
            this.reading = this.reading == thing ? undefined : thing;
            return;
        }

        const doors = this.things.filter(
            (item) => item.kind == 'door' && item.name == thing.name
        );

        // A door does not close on the player.
        if (doors.some((door) => door.open && isOverloadRect(entity, door))) {
            return;
        }

        thing.open = !thing.open;
        doors.forEach((door) => {
            if (thing.open) {
                this.open(door);
            } else {
                this.close(door);
            }
        });
    }
}
