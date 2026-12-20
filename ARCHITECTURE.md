# Architecture: Pixel Shinobi Rx

The sim is pure and deterministic. The renderer only reads it. Levels are data. Units are tiles (16 art px) and seconds, and y grows downward. A body's `(x, y)` is its feet centre.

| Module | Role |
|---|---|
| `src/core/defs.js` | `DT` (1/60), `TUNING` (movement, combat, guard AI), `PALETTE` (@pixel_ruins_action), `TILE_PX` |
| `src/levels/level.js` | Tile legend, `parseLevel(def)` (static map: `solid/oneway/spike/at`, spawn, goal, pickups), `validateLevel` (run by `tools/validate-level.mjs`) |
| `src/levels/level01.{json,js}` | Level 1-2: Stone Ruins. **Generated** by `tools/levels/build-level01.mjs`, so edit that and rerun it. |
| `src/levels/difficulty.js`, `size.js` | Pure level transforms. Difficulty scales entity hp/speed/count. Size chains a tile level k times. |
| `src/sim/game.js` | `createGame({seed, level, bus})`. Tile collision with 1-tile step-up, coyote time, jump cut, katana slash, energy, vials, combo, spikes with a checkpoint respawn, guard AI (patrol → alert → chase → windup → strike → recover, plus hurt), wisps. `game.nav(x, y)` is a Dijkstra cost-to-exit field. |
| `src/sim/autopilot.js` | `createBot({skill, seed})` does a look-ahead over 12 composite inputs plus `policy()`, scored on the nav field. At skill 0 it plays as a novice (no fighting, no pit jumps). |
| `src/render/tiles.js` | Paints the whole static level into one PixBuf (art-kit). Node-safe and tested. |
| `src/render/sprites.js` | Neo and guard character-kit humanoid rigs (`node tools/sprites.mjs src/render/sprites.js --bg '#2a323b'`). |
| `src/render/draw.js` | Camera, level layer, exit glow, pickups, guard sight cones, sprites, slash arcs, wisps, torchlight, vignette. |
| `src/render/hud.js` | The mockup HUD: portrait, health segments (2 per hp), energy, vial slots, COMBO, score, level label, minimap, outcome banner. |
| `src/audio/sounds.js` | Pure sound data: `SHINOBI_SFX` recipes, `EVENT_SFX`/`EVENT_JINGLE` (every sim bus event → a sound; a test enforces it), the `RUINS_THEME` loop (D in-scale, 112 bpm), win/lose jingles. |
| `src/audio/player.js` | Browser-only. `createAudio({getSettings})` pre-renders the sounds with audio-kit into AudioBuffers on the first key or pointer press (autoplay policy), routes bus events, loops music per state (`menu`/`play`/`over`), applies master/sfx/music/mute. With no AudioContext it does nothing. |
| `src/main.js` | Menu, keyboard and touch input to `{dx, dy, jump, attack, heal, mana}`, fixed-step loop, `window.__game` smoke handle. |

## Input contract
`update(dt, {dx, dy, jump, attack, heal, mana})`. `dy < -0.5` also counts as a jump, and `dy > 0.5` drops through one-way ledges. Potions trigger on the press edge. Holding attack repeats the slash at its cooldown.

## Legacy open levels
A level with no `tiles` (`{width, height, player, goal, entities}`) parses as a flat-floor room, and its kind-less entities become full-height wisps. This keeps the factory's generic botplay contract tests meaningful.

## Gates
`npm run verify` runs, in order: import lint, tests, lore, level validation, botplay at ≥80% per level, and the menu click-through. `npm run build && npm run smoke:web` builds the single-file game and smoke-tests it.
