# Plan: Japanese Castle biome (Level 2-1) — 2026-12-20

Spec: `../raw-specs/pixel-shinobi-rx-game/biomes-and-tilesets.md` §2 "Outdoor Japanese Castle (Night)". Reference image: `../raw-specs/pixel-shinobi-rx-game/images/scene-japanese-castle.png` (look only, not shipped).
Look: an outdoor night castle; mossy *ishigaki* stone ramparts with irregular blocks; stone stairs; a curved red-brown wooden bridge with railings; red torii; dark *kawara* tiled roofs; paper lanterns (*chochin*), stone lanterns (*toro*), iron braziers; cyan wisps; twisted pines; a moonlit main keep (*tenshu*) silhouette and mountains behind; a starry navy sky.

## Decisions (defaults chosen; the user can change them)

- **Progression:** winning Level 1-2 offers the next stage (Enter / tap on the win banner) → Level 2-1. `?level=level02` jumps straight there (screenshots, smoke). R still replays the current level. The level order is a list in one place (`src/levels/index.js`).
- **Same tile legend, biome-specific painting.** `level.biome` picks the painter: `'stone-ruins'` (today's art, unchanged) or `'castle-night'`. In the castle: `#` = rampart stone, `S` = stone steps, `=` = wooden bridge deck/walkway (one-way), `T` = paper lantern light, `I` = torii pillar (background), `.` = castle wall / timber backdrop, `' '` = open night sky. One new legend char, `R` = kawara roof (one-way, the sim treats it like `=`), so roofs are walkable.
- **Outdoor:** no ceiling rows; the sky is painted per frame (or once) behind the level with a parallax keep and mountain silhouette (draw.js), so it scrolls slower than the level.
- **Audio:** reuse the Stone Ruins theme for now; a castle theme is a later step.
- **Art is procedural** (art-kit), like Stone Ruins. The generated tileset sheet is not sliced in this step.

## Steps

1. Level registry + progression: `src/levels/index.js` (ordered list, `levelById`, `nextLevel`); `main.js` (`?level=`, next-stage on win); the HUD win banner hint; `level02` stub. Tests.
2. `R` roof tile: legend, `parseLevel` oneway, validator; sim tests.
3. `tools/levels/build-level02.mjs` → `src/levels/level02.{json,js}`: ~140x18, outdoor; ramparts, stairs, the bridge over a drop, roof-hopping, torii, 3-4 guards, 2 wisps, vials, exit gate. Bot ≥80% (skill 1), novice < 100%.
4. Castle painter in `src/render/tiles.js` (dispatch on biome; Stone Ruins pixels unchanged) + sky/keep parallax and lantern glow in `draw.js`. Screenshots.
5. Gates: tests, verify, build, smoke:web. Docs: ARCHITECTURE, README, CHECKPOINT.
