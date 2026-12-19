---
name: verify-game
description: Use to check that a change in src/ type checks, builds and works, before reporting it done or opening a pull request.
---

# Verify the game

Run from the repository root (`yarn install` first if `node_modules/` is missing):

```sh
yarn typecheck
yarn format:check
yarn lint
yarn test   # builds, then runs the Lua tests (needs luajit)
```

- ESLint already fails on existing code. Compare with the result without your change and report only new errors.
- The tests only cover code that runs without LÖVE. For behavior changes, run `yarn love` after the build and check movement, jumping, wall sliding and collectibles. It needs LÖVE 11.x and a display.
- If you could not run the game, say so. A successful build does not show that the behavior is right.
