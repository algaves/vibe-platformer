const GRAVITY = 1500;
/** Seconds the pieces stay on screen. */
const LIFETIME = 0.7;

interface Piece {
    x: number;
    y: number;
    velocityX: number;
    velocityY: number;
}

/** The four pieces of a broken block, flying apart. They do not collide. */
export class Debris {
    public readonly pieces: Piece[] = [];
    private age = 0;

    constructor(x: number, y: number, size: number) {
        for (const side of [-1, 1]) {
            for (const speed of [-450, -250]) {
                this.pieces.push({
                    x: x + size / 2 + (side * size) / 4,
                    y: y + size / 2,
                    velocityX: side * 120,
                    velocityY: speed,
                });
            }
        }
    }

    update(dt: number) {
        this.age += dt;

        this.pieces.forEach((piece) => {
            // The exact path, so that it does not depend on the frame rate.
            piece.x += piece.velocityX * dt;
            piece.y += piece.velocityY * dt + (GRAVITY * dt * dt) / 2;
            piece.velocityY += GRAVITY * dt;
        });
    }

    get done(): boolean {
        return this.age >= LIFETIME;
    }
}
