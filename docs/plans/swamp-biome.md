# Plan: Misty Ancient Swamp biome (Level 4-1): 2026-12-21

Spec: `../raw-specs/pixel-shinobi-rx-game/biomes-and-tilesets.md` §4 "Misty Ancient Swamp (Night)". Reference images: `scene-misty-swamp.png`, `tileset-misty-swamp.png` (used for the look only; not shipped).
Look: dark reflective water with lily pads and mist, weeping willows and twisted trees, mossy sunken ruins and steps, boardwalks and a rope bridge, a small shrine, cattails, amber lanterns and braziers, cyan wisps.

## Decisions (these are defaults; the user can change them)

- **Order:** Level 4-1 comes after Level 3-1; `?level=level04` jumps there.
- **Water is the hazard tile `^`.** It is two rows deep on a stone bed, so falling in costs health and respawns you at the last safe ground, exactly like spikes. There are no new tiles or mechanics.
- **Reuse:** the swamp's stone, shrines, walkways and torii are the bamboo painters (the reference tilesets share the same ruins). The bamboo layer and sky were hash-pinned *before* the exports were added.
- **Braziers burn:** light points marked `flame: true` (braziers on stone) get the live flame in `draw.js`. Every other outdoor lantern still only glows, so the castle and bamboo levels are unchanged.
- **Harder again:** seven guards and four wisps. The skill-1 bot still clears it 10/10 on every difficulty tier, so its feel needs a human.
- **Audio:** this level reuses the Stone Ruins theme.

## Steps (all done)

1. `tools/levels/build-level04.mjs` → `src/levels/level04.{json,js}`, plus a registry entry and tests (data twin, water shape, size chain, bot clearability).
2. `src/render/swamp.js`, plus the dispatch in `tiles.js`, `draw.js` (`OUTDOOR`, the flame flag) and `hud.js`. Tests and screenshots.
3. Gates (build host) and docs.
