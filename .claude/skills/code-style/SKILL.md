---
name: code-style
description: Use when writing or reviewing TypeScript in src/ or Lua in test/, so new code keeps the style and structure of the existing code.
---

# Code style and structure

Match the file you are editing. Prettier (`.prettierrc`) settles layout: 4 spaces, single quotes, semicolons, ES5 trailing commas. Run `yarn format` instead of formatting by hand.

## Where code goes

| Path                    | Holds                                                       |
| ----------------------- | ----------------------------------------------------------- |
| `src/main.ts`           | LÖVE callbacks and wiring only: create, update, draw        |
| `src/collision.ts`      | The generic library: `Vector2`, `Rect`, responses, systems  |
| `src/broadphase/`       | Other collision systems, extending `LinearCollision`        |
| `src/graphics/`         | Spritesheets and animator, generic                          |
| `src/tilemap/`          | Tiled map loading and drawing helpers, generic              |
| `src/levels/`           | Maps exported from Tiled as JSON                            |
| `src/dynamic/`          | Game objects and per-frame game logic                       |
| `src/dynamic/entities/` | Entity classes with state, one per file                     |
| `src/types/`            | One tuple type alias per file                               |
| `src/utils/`            | Small helpers; `utils/objects/` holds capability interfaces |

The generic modules (`collision.ts`, `broadphase/`, `graphics/`, `tilemap/`) hold no game rules: no tile ids and no input. Only drawing and loading in `graphics/` touch `love.*`, so that parsing and timing can be tested without LÖVE. Game rules live in `dynamic/`.

## Shape of the code

- **Domain objects are classes** that extend `Rect` (`Tile`, `DynamicEntity`, `MovingPlatform`). Fields are `public` and hold state; the constructor calls `super(position, size)` first.
- **Behaviour is plain exported functions** that receive what they need (`processEntityFromWorld(dt, entity, input, system, level, tiles)`), not methods with hidden globals. Input is read into a plain object (`readInputControl`) and passed along.
- **Variants are data or strategies**, not `switch` on ids: collision responses are functions registered by name in a `Map`; tile types are entries in `tileTypes`.
- **Interfaces describe capabilities** (`ArithmeticObject`, `ReferenceObject<T>`, `StringObject`, `CollisionSystem<T>`), and classes `implements` or extend them.
- **`Vector2` operations are variadic and return a new vector** (`a.add(b, c)`); `assign` and `move` mutate. Use `Vector2` for positions, sizes and displacements, and the `left` / `right` / `top` / `bottom` setters to place a `Rect`.
- **Module state** in `main.ts` is `let` at the top, grouped under block comments such as `/* World variables */`. LÖVE callbacks are assigned as arrows: `love.load = () => { ... };`.

## Imports and exports

- Use the aliases `@/...` and `@utils/...`, never relative paths.
- Named exports by default. `export default` is used for `DynamicEntity` and the aliases in `types/`.

## Naming

- `PascalCase` for classes, interfaces, types and enums; `camelCase` for functions and variables.
- Tuning constants of the physics are `UPPER_SNAKE_CASE` at the top of their file. Defaults in `main.ts` are `camelCase` (`defaultColor`).
- Predicates and flags read as `isJump`, `isGround`, `onLadder`, `inWater`.
- Some names are misspelled and are part of the API: `ColisionInformation`, `isOverloadRect`, `detectOverloadRect`, `ResponseFuntion`, `diference`. Use them as they are; rename only in a refactor of its own.

## Idioms

- Compare with `==` and `!=`, and check optionals with `typeof x == 'undefined'` or `?.`.
- `forEach` over collision lists and `Set`s; `for...of` or an indexed `for` when the loop needs `continue` or a range.
- Braces on every `if`, one blank line between steps of a function.
- Comments are short, in English, and say why. Public members that need explaining get a `/** ... */` line.
- Speeds are per second and scaled by `dt`; nothing depends on the frame rate.

## Lua pitfalls

The code runs as LuaJIT, so JavaScript habits can change behaviour:

- `0` and `''` are truthy. `value || fallback` only replaces `nil` and `false`.
- Arrays start at 0 in TypeScript and at 1 in the Lua you see from `test/`.
- Closures handed to LÖVE need `/** @noSelf **/` when they are returned from a function (see `utils/utilities.ts`).

## Tests

`test/*.lua` run the built `dist/` with `luajit`, using `test('what should happen', function() ... end)` from `test/harness.lua`. Movement tests run at 30, 60 and 144 FPS.

After a change, follow the `verify-game` skill.
