/* Sequences of frames over time. Frames can be anything: a gid, a name. */

export interface AnimationFrame<T> {
    readonly value: T;
    /** Seconds. */
    readonly duration: number;
}

export interface Clip<T> {
    readonly frames: AnimationFrame<T>[];
    /** Without it, the last frame stays. */
    readonly loop: boolean;
}

/** A clip whose frames all last the same. */
export function clip<T>(values: T[], duration: number, loop = true): Clip<T> {
    return {
        frames: values.map((value) => ({ value, duration })),
        loop,
    };
}

export class Animator<T> {
    private index = 0;
    private elapsed = 0;

    constructor(
        private readonly clips: Record<string, Clip<T>>,
        private name: string
    ) {}

    /** Starts a clip; playing the current one does not restart it. */
    play(name: string) {
        if (name != this.name) {
            this.name = name;
            this.index = 0;
            this.elapsed = 0;
        }
    }

    update(dt: number) {
        const { frames, loop } = this.clips[this.name];

        this.elapsed += dt;

        // The tolerance absorbs the rounding of adding up many small steps.
        while (
            frames[this.index].duration > 0 &&
            this.elapsed >= frames[this.index].duration - 0.000001 &&
            (loop || this.index < frames.length - 1)
        ) {
            this.elapsed -= frames[this.index].duration;
            this.index = (this.index + 1) % frames.length;
        }
    }

    get value(): T {
        return this.clips[this.name].frames[this.index].value;
    }
}
