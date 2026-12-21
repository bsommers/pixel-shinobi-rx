---
status: COMPLETE (slice 1) — waiting on a human playtest
next: `npm start` then play http://localhost:4781
depends: [game-factory]
---

# Handoff — pixel-shinobi-rx — 2026-12-20

For a fresh session with no context. Full state is in `CHECKPOINT.md`; the module contract is in `ARCHITECTURE.md`.

## Start here (about 2 minutes)

1. `git status -sb`: expect `main...origin/main` with a clean tree. The last code commit is `ef647e2` (castle painter); docs commits sit on top. If the castle commits aren't pushed yet, expect `ahead N`.
2. Baseline: `npm test` (expect 242 pass) and `npm run verify` (expect `VERIFY OK`). Run them on the Linux build host when it answers ssh (see the user's global instructions); otherwise run locally and say so.
3. Read `CHECKPOINT.md` → "Gotchas" before changing kits, generated files or game-factory.

## What this session did (2026-12-20)

1. **Upstreamed the sprite-sheet slicer** into game-factory art-kit (`src/kits/art-kit/slice.js`: `sliceSheet`, `shelfAtlas` + primitives). PR #43 was rebased past #41/#42 and squash-merged as `883730d` after CI passed 6/6; the branch and worktree are deleted.
2. **Switched the game to the kit slicer**: art-kit files copied in, `build-neo-sheet.mjs` rewritten, regenerated output byte-identical, local slicer removed (`692c9e1`).
3. **Lengthened Level 1-2** from 72 to 148 tiles with five new sections; the bot's clear time went from ~9.7 s to ~21 s, and the novice still never clears (`498959f`).
5. **Japanese Castle biome, Level 2-1** (`076ef76`..`ebfd196`): level registry and win → Enter/tap → next stage, `?level=level02`, new `R` roof tile (one-way), `tools/levels/build-level02.mjs`, procedural castle painter with a parallax night sky, moon, keep and lanterns. Plan: `docs/plans/castle-biome.md`. Level01 is byte-identical and its painted pixels are pinned by a hash test.
4. **Bundled Press Start 2P** as "Shinobi Pixel" (an OFL-compliant subset, 2.2 KB), with license files in every build output and HUD overlaps fixed (`32edc0a`).

## Waiting on the user

- **Playtest by hand**: jump and slash feel, the audio mix (no one has listened yet), and the moat ledge gaps. For Level 2-1: is it too easy (the bot clears it even on insane)? Do the gatehouse roofs read as roofs? Is it OK to reuse the Stone Ruins music? This can't be automated; ask the user to play and report.
- **What to build next**: another biome or level, or the Sprite & Tileset Editor work in game-factory. Not decided; ask before starting.

## Don't

- Don't edit generated files (`src/levels/level01.*`, `src/render/neo-sheet.data.js`, `src/render/hud-font.data.js`, `assets/neo-sheet.manifest.json`). Edit their `tools/` generators and rerun them.
- Don't rename the font back to "Press Start 2P": a subset is a modified version, and the OFL forbids the reserved name for it.
- Don't touch the main game-factory checkout's uncommitted changes (another session's work); use a worktree.
- Push or open PRs only when the user asks (they approved each push this session one at a time).
