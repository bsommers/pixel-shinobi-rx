# Plan: Ancient Bamboo Forest biome (Level 3-1): 2026-12-20

Spec: `../raw-specs/pixel-shinobi-rx-game/biomes-and-tilesets.md` §3 "Ancient Bamboo Forest (Night)". Reference images: `scene-bamboo-forest.png`, `tileset-bamboo-forest.png` (used for the look only; not shipped).
Look: tall moonlit bamboo, mossy weathered stone terraces and steps, wooden rope walkways, a small wooden shrine, torii markers, stone and paper lanterns, cyan wisps, misty depth.

## Decisions (these are defaults; the user can change them)

- **Order:** Level 3-1 comes after Level 2-1 in `src/levels/index.js`; `?level=level03` jumps there.
- **No new tiles or mechanics.** This uses the shared legend, read through the bamboo lens. `#` is a terrace, `S` is steps, `=` is a rope walkway, `R` is a mossy shrine roof (one-way; the `.` under it is the shrine body), `T` is a lantern (a stone toro on stone, else a paper lantern on a pole), `I` is a torii, `^` is bamboo stakes, `.` is a ruin wall and `' '` is open grove.
- **Renderer:** `draw.js` has an `OUTDOOR` table (biome → painter, moon spot, night tint), replacing the castle-only flag. Outdoor lanterns are painted, so only their glow is dynamic.
- **Harder than the castle:** six guards and three wisps (the castle has four and two). The skill-1 bot still clears it 10/10 on every difficulty tier, so its feel needs a human.
- **Audio:** this level reuses the Stone Ruins theme, as the castle does.
- **Pins:** the castle layer and sky hashes are now pinned (`test/render/bamboo.test.mjs`), next to the existing Stone Ruins pin.

## Steps (all done)

1. `tools/levels/build-level03.mjs` → `src/levels/level03.{json,js}`, plus a registry entry and tests (data twin, size chain, bot clearability).
2. `src/render/bamboo.js`, plus the dispatch in `tiles.js`, `draw.js` (`OUTDOOR`) and `hud.js` (the lose line for each biome). Tests and screenshots.
3. Gates and docs.
