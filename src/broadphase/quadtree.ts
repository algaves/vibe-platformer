import { LinearCollision, Rect, Vector2 } from '@/collision';

const CAPACITY = 8;
const MAX_DEPTH = 8;

const touches = (a: Rect, b: Rect): boolean =>
    a.left <= b.right &&
    a.right >= b.left &&
    a.top <= b.bottom &&
    a.bottom >= b.top;

const contains = (outer: Rect, inner: Rect): boolean =>
    inner.left >= outer.left &&
    inner.right <= outer.right &&
    inner.top >= outer.top &&
    inner.bottom <= outer.bottom;

/** An item stays in the deepest node that fully contains it. */
class Node<T extends Rect> {
    private items: Set<T> = new Set();
    private children: Node<T>[] = [];

    constructor(
        private readonly bounds: Rect,
        private readonly depth: number
    ) {}

    insert(item: T, nodes: Map<T, Node<T>>) {
        const child = this.childFor(item);

        if (child) {
            child.insert(item, nodes);
            return;
        }

        this.items.add(item);
        nodes.set(item, this);

        if (
            this.items.size > CAPACITY &&
            this.children.length == 0 &&
            this.depth < MAX_DEPTH
        ) {
            this.split(nodes);
        }
    }

    remove(item: T) {
        this.items.delete(item);
    }

    collect(area: Rect, found: T[]) {
        this.items.forEach((item) => {
            if (touches(area, item)) {
                found.push(item);
            }
        });

        for (const child of this.children) {
            if (touches(area, child.bounds)) {
                child.collect(area, found);
            }
        }
    }

    private childFor(item: Rect): Node<T> | undefined {
        return this.children.find((child) => contains(child.bounds, item));
    }

    private split(nodes: Map<T, Node<T>>) {
        const { x, y } = this.bounds;
        const half = new Vector2(this.bounds.width / 2, this.bounds.height / 2);

        for (const [column, row] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
        ]) {
            const position = new Vector2(x + column * half.x, y + row * half.y);
            this.children.push(
                new Node(new Rect(position, half), this.depth + 1)
            );
        }

        [...this.items].forEach((item) => {
            const child = this.childFor(item);

            if (child) {
                this.items.delete(item);
                child.insert(item, nodes);
            }
        });
    }
}

/**
 * A quadtree over `bounds`; items outside it are kept in the root. Same results
 * as `LinearCollision`, provided the moving rect does not start inside a solid
 * item.
 */
export class QuadTreeCollision<T extends Rect> extends LinearCollision<T> {
    private root: Node<T>;
    private nodes: Map<T, Node<T>> = new Map();
    private order: Map<T, number> = new Map();
    private counter = 0;

    constructor(private readonly bounds: Rect) {
        super();
        this.root = new Node(bounds, 0);
    }

    add(item: T) {
        if (this.order.has(item)) {
            return;
        }

        super.add(item);
        this.order.set(item, this.counter++);
        this.root.insert(item, this.nodes);
    }

    remove(item: T) {
        super.remove(item);
        this.order.delete(item);
        this.nodes.get(item)?.remove(item);
        this.nodes.delete(item);
    }

    update(item: T) {
        if (this.order.has(item)) {
            this.nodes.get(item)?.remove(item);
            this.root.insert(item, this.nodes);
        }
    }

    clear() {
        super.clear();
        this.nodes.clear();
        this.order.clear();
        this.root = new Node(this.bounds, 0);
    }

    protected query(area: Rect): T[] {
        const found: T[] = [];
        this.root.collect(area, found);

        return found.sort((a, b) => this.order.get(a)! - this.order.get(b)!);
    }
}
