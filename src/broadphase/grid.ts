import { LinearCollision, Rect } from '@/collision';

/**
 * Buckets items in square cells, so a move only tests the items around it.
 * Gives the same results as `LinearCollision`, provided the moving rect does
 * not start inside a solid item.
 */
export class GridCollision<T extends Rect> extends LinearCollision<T> {
    private cells: Map<number, Set<T>> = new Map();
    /** The cells holding each item, kept because items move in place. */
    private keys: Map<T, number[]> = new Map();
    private order: Map<T, number> = new Map();
    private counter = 0;

    constructor(private readonly cellSize: number = 64) {
        super();
    }

    add(item: T) {
        if (this.keys.has(item)) {
            return;
        }

        super.add(item);
        this.order.set(item, this.counter++);
        this.insert(item);
    }

    remove(item: T) {
        super.remove(item);
        this.order.delete(item);
        this.extract(item);
    }

    update(item: T) {
        if (this.keys.has(item)) {
            this.extract(item);
            this.insert(item);
        }
    }

    clear() {
        super.clear();
        this.cells.clear();
        this.keys.clear();
        this.order.clear();
    }

    protected query(area: Rect): T[] {
        const found: Set<T> = new Set();

        for (const key of this.keysFor(area)) {
            this.cells.get(key)?.forEach((item) => found.add(item));
        }

        return [...found].sort(
            (a, b) => this.order.get(a)! - this.order.get(b)!
        );
    }

    private insert(item: T) {
        const keys = this.keysFor(item);
        this.keys.set(item, keys);

        for (const key of keys) {
            let cell = this.cells.get(key);

            if (!cell) {
                cell = new Set();
                this.cells.set(key, cell);
            }

            cell.add(item);
        }
    }

    private extract(item: T) {
        for (const key of this.keys.get(item) || []) {
            this.cells.get(key)?.delete(item);
        }

        this.keys.delete(item);
    }

    private keysFor(rect: Rect): number[] {
        const keys: number[] = [];
        const size = this.cellSize;

        for (
            let row = Math.floor(rect.top / size);
            row <= Math.floor(rect.bottom / size);
            row++
        ) {
            for (
                let column = Math.floor(rect.left / size);
                column <= Math.floor(rect.right / size);
                column++
            ) {
                keys.push(row * 65536 + column);
            }
        }

        return keys;
    }
}
