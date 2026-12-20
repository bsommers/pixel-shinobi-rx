---
status: SCAFFOLDED 2026-12-20 — game-factory --web (kits art,character), Apache-2.0, npm test 175/175 + verify OK; public repo pixel-shinobi-rx
next: build slice 1 — level 1-2 Stone Ruins: Neo (kit rig), one guard, full HUD
depends: [game-factory (scaffold, character-kit humanoid rig, tools/sprites.mjs), raw-specs]
---

# Checkpoint — pixel-shinobi-rx — 2026-12-20

Third game: **Pixel Shinobi Rx**, a 2D side-scrolling pixel-art ninja stealth/action platformer starring Neo. Nothing is built yet. Hub checkpoint: `../docs/CHECKPOINT.md`.

## Source specs (read these first)

- Game: `../raw-specs/pixel-shinobi-rx-game/README.md` — HUD (health, energy, potion slot, combo, level label, minimap), `neo-spritesheet.md` (5x4 sheet on `#000000`, pivot `{x:0.5,y:0.95}`), `biomes-and-tilesets.md` (Stone Ruins, Japanese Castle, Bamboo Forest, Misty Swamp), `styles.md`, `images/` (8 generated mockups/tilesets).
- Tooling: `../raw-specs/sprite-editor-studio/` — Sprite & Tileset Editor spec, prototype phase 1+, asset workflow (black-to-alpha keying), manifest examples.
- Missing user uploads: `image-0.png` (5x4 pose reference), `image-1.png` (Neo portrait), `image-3.png` (stone dungeon tileset).
- Related: 3D Shinobi Rx (`../shinobi-rx/`), Pallet Runner (`../pallet-runner/`), shared art in `../assets-library/`.

## Reusable already

- game-factory `character-kit/humanoid.js` + `tools/sprites.mjs` (sprite creator, 2026-12-19): procedural 20x32 rigs with idle/run/climb/jump/stun, contrast/palette checks. Neo already exists as a rig in `../pallet-runner/src/ui/runner-sprites.js`.
- game-factory `art-kit` (`PixBuf`, `lockPalette`, `packSheet`, `encodePng`) for sheet packing.

## Decisions (2026-12-20)

1. Engine: web Canvas2D (Pages-playable, game-factory `--web`).
2. Art: both — procedural kit rigs first, then the 5x4 sheet keyed to alpha.
3. Sprite & Tileset Editor: folded into game-factory's sprite tool (`tools/web/sprites.mjs`).
4. First slice: level 1-2 Stone Ruins with Neo, one guard, and the full HUD.
5. Repo: public GitHub `pixel-shinobi-rx`, Apache-2.0 (like siblings).

Path corrections (verified 2026-12-20): kits live at game-factory `templates/web-project/src/kits/{character-kit,art-kit}/`; the sprite tool is `tools/web/sprites.mjs`.

## Open decisions (originally asked)

1. Engine: web Canvas2D (like Pallet Runner, Pages-playable) or Godot 2D (like Shinobi Rx)?
2. Art source: procedural kit rigs, the generated 5x4 sheet keyed to alpha, or both?
3. Is the Sprite & Tileset Editor a separate tool repo, or folded into game-factory's sprite creator?
4. First slice: one level (e.g. 1-2 Stone Ruins) with Neo, a guard, and the HUD?
5. GitHub repo name/visibility (siblings are public, Apache-2.0).

## Next commands

After decisions, from `..` (web example): `/home/bill/src/fun/game-factory/bin/factory new pixel-shinobi-rx "Pixel Shinobi Rx" --web --with kits=art,character` (move this file aside first if `new` refuses a non-empty dir; options: `factory help`).
