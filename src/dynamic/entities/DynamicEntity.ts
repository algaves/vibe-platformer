import { Rect, Vector2 } from '@/collision';
import RGB from '@/types/color';

class DynamicEntity extends Rect {
    public color: RGB;
    /** In pixels per second; positive `y` is down. */
    public velocity: Vector2;
    public isJump: boolean;
    public isGround: boolean;
    public isSlipping: boolean;
    public score: number;

    constructor(position: Vector2, size: Vector2, color: RGB) {
        super(position, size);

        this.color = color;
        this.velocity = new Vector2();
        this.isJump = false;
        this.isGround = false;
        this.isSlipping = false;
        this.score = 0;
    }
}

export default DynamicEntity;
