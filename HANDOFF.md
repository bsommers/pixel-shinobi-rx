---
status: COMPLETE (Bamboo Forest, Level 3-1): waiting on a human playtest; the bamboo commits are local and not pushed
next: `npm start` then play http://localhost:4781/?level=level03
depends: [game-factory]
---

# Handoff: pixel-shinobi-rx, 2026-12-20 (late)

This is for a fresh session with no context. The full state is in `CHECKPOINT.md`, and the module contract is in `ARCHITECTURE.md`.

## Start here (about 2 minutes)

1. Run `git status -sb`. Expect a clean tree, with `main` ahead of `origin/main` by the bamboo commits. The castle commits were pushed (`0e0188a`).
2. Baseline: `npm test` (expect 251 pass) and `npm run verify` (expect `VERIFY OK`). Run them on the Linux build host when it answers ssh; otherwise run locally and say so.
3. Read the "Gotchas" section of `CHECKPOINT.md` before changing kits, generated files or game-factory.

## What this session did

1. Pushed the castle commits (`4fa2a4e..0e0188a`).
2. **Level 3-1: Bamboo Forest** (`biome: 'bamboo-night'`), 150x18 tiles with 6 guards and 3 wisps and no new tiles or mechanics: `tools/levels/build-level03.mjs`, `src/render/bamboo.js` (painter and a parallax bamboo sky), and an `OUTDOOR` biome table in `draw.js`. The plan is `docs/plans/bamboo-biome.md`. The castle and Stone Ruins pixels are pinned by hash tests and unchanged.

## Waiting on the user

- **Playtest by hand:** is Level 3-1 harder than 2-1? (The bot clears both 10/10 on every difficulty tier, so only a human can tell.) Do the stake pits, the rope walkways and the stilted roof read clearly? Is it OK to keep reusing the Stone Ruins music? The castle questions from last session are still open too.
- **Push** the bamboo commits once approved.
- **What next:** the Misty Swamp (the last biome in the spec, §4), per-biome music, or the Sprite & Tileset Editor in game-factory. Ask before starting.

## Don't

- Don't edit generated files (`src/levels/level0*.{json,js}`, `src/render/neo-sheet.data.js`, `src/render/hud-font.data.js`, `assets/neo-sheet.manifest.json`). Edit their generators in `tools/` and rerun them.
- Don't rename the font back to "Press Start 2P": a subset is a modified version, and the OFL forbids the reserved name for it.
- Don't touch the uncommitted changes in the main game-factory checkout (another session's work); use a worktree.
- Push or open PRs only when the user asks.
