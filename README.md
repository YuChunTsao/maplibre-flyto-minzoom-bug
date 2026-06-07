# maplibre-flyto-minzoom-bug

Side-by-side demo to reproduce / verify the fix for the maplibre-gl-js
`flyTo` / `fitBounds` + `minZoom` bug ([#6839](https://github.com/maplibre/maplibre-gl-js/issues/6839)).

The left map loads a **before** build (buggy), the right loads an **after** build (fixed).

## Setup: build maplibre-gl-js

### 1. Build the "before" snapshot

```bash
# Inside maplibre-gl-js repo, on the buggy commit/branch
npm run build-dist

cp dist/maplibre-gl.mjs         /path/to/this/project/src/libs/before/maplibre-gl.mjs
cp dist/maplibre-gl-worker.mjs  /path/to/this/project/public/before/maplibre-gl-worker.mjs
cp dist/maplibre-gl.css         /path/to/this/project/public/before/maplibre-gl.css
```

### 2. Build the "after" snapshot

```bash
# Switch to the fix commit/branch
npm run build-dist

cp dist/maplibre-gl.mjs         /path/to/this/project/src/libs/after/maplibre-gl.mjs
cp dist/maplibre-gl-worker.mjs  /path/to/this/project/public/after/maplibre-gl-worker.mjs
cp dist/maplibre-gl.css         /path/to/this/project/public/after/maplibre-gl.css
```

## Run

```bash
pnpm install
pnpm dev
```
