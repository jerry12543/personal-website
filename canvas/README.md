# Infinite canvas

**Adding or updating an item?** Edit [`data/interests.json`](../data/interests.json)
and add any new images to [`data/assets/`](../data/assets/). No build needed.

**Changing how the gallery works?** Edit the code in [`source/`](source/), then
run from the repository root:

```sh
cd canvas/source
npm ci # first time, or after the lockfile changes
npm run build:modal
```

The build replaces `canvas/modal-canvas.iife.js` and `canvas/modal-canvas.css`.
Commit both generated files with the source changes. GitHub Pages serves them
as-is and doesn't run the build. The root `modal-canvas.js` is the homepage's
loader and doesn't need to be built.
