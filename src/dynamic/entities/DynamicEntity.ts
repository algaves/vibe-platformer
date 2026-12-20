import { Rect, Vector2 } from '@/collision';
import { TileType } from '@/dynamic/tiles';
import RGB from '@/types/color';

class DynamicEntity extends Rect {
    public color: RGB;
    /** Where the player looks: -1 left, 1 right. */
    public facing: number;
    public isDucking: boolean;
    /** Seconds left of showing the hit after a respawn. */
    public hurtTime: number;
    /** In pixels per second; positive `y` is down. */
    public velocity: Vector2;
    public isJump: boolean;
    public isGround: boolean;
    public isSlipping: boolean;
    public score: number;
    /** Tile stood on, as of the previous frame. */
    public riding?: Rect;
    /** Trampoline that launched the player on this frame. */
    public bounced?: Rect;
    /** Block broken on this frame. */
    public broken?: Rect;
    /** Zones overlapped on the previous frame. */
    public inWater: boolean;
    public onLadder: boolean;
    public isClimbing: boolean;
    /** Type of the tile stood on, as of the previous frame. */
    public surface?: TileType;
    /** Jump was down on the previous frame. */
    public jumpHeld: boolean;
    /** Side of the last wall touched in the air: -1 left, 1 right. */
    public wallSide: number;
    /** Seconds left to jump off that wall. */
    public wallTime: number;
    /** Seconds left of a wall jump, while horizontal input is ignored. */
    public kickTime: number;

    constructor(position: Vector2, size: Vector2, color: RGB) {
        super(position, size);

        this.color = color;
        this.facing = 1;
        this.isDucking = false;
        this.hurtTime = 0;
        this.velocity = new Vector2();
        this.isJump = false;
        this.isGround = false;
        this.isSlipping = false;
        this.score = 0;
        this.inWater = false;
        this.onLadder = false;
        this.isClimbing = false;
        this.jumpHeld = false;
        this.wallSide = 0;
        this.wallTime = 0;
        this.kickTime = 0;
    }
}

export default DynamicEntity;
