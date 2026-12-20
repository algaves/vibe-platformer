/** Size the game is designed for, in world pixels. */
const WIDTH = 800;
const HEIGHT = 600;

/**
 * Scales the world so that at least `WIDTH` x `HEIGHT` of it fits the window;
 * a window of another shape shows more, instead of black bars.
 */
export function viewport(width: number, height: number) {
    const scale = Math.min(width / WIDTH, height / HEIGHT);

    return { scale, width: width / scale, height: height / scale };
}
