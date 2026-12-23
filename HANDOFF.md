---
status: COMPLETE (Level 1 eased + the barrel tower, the Cask Brute and the mallet, 2026-12-22): waiting on a human playtest; the tower commit is LOCAL
next: `npm start`, then play http://localhost:4781/?level=level01
depends: [game-factory]
---

# Handoff: pixel-shinobi-rx, 2026-12-22

This is for a fresh session with no context. The full state is in `CHECKPOINT.md`, and the module contract is in `ARCHITECTURE.md`.

## Start here (about 2 minutes)

1. Run `git status -sb`. Expect a clean tree, with `main` ahead of `origin/main` by the barrel-tower commit until it is pushed.
2. Baseline: `npm test` (expect 287 pass) and `npm run verify` (expect `VERIFY OK`). Run them on the Linux build host when it answers ssh; otherwise run locally and say so.
3. Read the "Gotchas" section of `CHECKPOINT.md` before changing kits, generated files or game-factory.

## What this session did (2026-12-22)

1. Pushed the boss commits and a docs fix (`9041075`).
2. Feedback: Level 1 too hard and the game a bit dull; asked for an enemy rolling barrels down a stack and a tool to smash them. Built an original take (plan: `docs/plans/barrel-tower.md`): Level 1 eased (Neo 7 hp, 2-hp guards, wider ledges, more vials) and ends in **the barrel tower** with **the Cask Brute** (`src/sim/barrels.js`, entity `brute`), casks that zig-zag down, and the **mallet** pickup (`m`). The bot policy learned to climb stairs in chimneys. 287/287 tests and every gate green on the build host; botplay 10/10 on every tier.
3. The commit is local. Push only when the user approves.

## Earlier (2026-12-21, second session)

1. Pushed the biome music docs commit (`439a491`).
2. **Level 5-1: Moonlit Keep, the final stage, with the Iron Oni** (plan: `docs/plans/final-boss.md`). The sim is `src/sim/boss.js` (entity kind `boss`, tuning `TUNING.boss`), wired into `game.js`: the arena locks when he wakes, and the gate stays sealed until he falls. The level comes from `tools/levels/build-level05.mjs` (castle biome, so no new painter). The bot fights bosses. Render: the Oni rig, telegraphs, shockwaves, barred gate, boss bar and THE END screen. Audio: `BOSS_THEME` plus `roar`, `bosshit`, `slam` and `bossdown`; a level's `music` field overrides its biome theme.
3. Evidence: 278/278 tests, verify and build, web and desktop smoke all green on the build host; level05 botplay 10/10 on every tier and at size 2, 0/10 at skill 0. Screenshots are in `out/shots/boss/`.

## Waiting on the user

- **Playtest the duel:** are the telegraphs readable, and is he fair but hard? The bot sees the future, so it hardly gets hit; only a human can judge. Also the open questions from before: whether difficulty climbs across the stages, and how the music mix sounds (no one has listened to any theme yet, the boss theme included).
- **What next:** the Sprite & Tileset Editor in game-factory, more levels, or a run-total score. Ask before starting.

## Don't

- Don't edit generated files (`src/levels/level0*.{json,js}`, `src/render/neo-sheet.data.js`, `src/render/hud-font.data.js`, `assets/neo-sheet.manifest.json`). Edit their generators in `tools/` and rerun them.
- Don't rename the font back to "Press Start 2P": a subset is a modified version, and the OFL forbids the reserved name for it.
- Don't touch the uncommitted changes in the main game-factory checkout (another session's work); use a worktree.
- Push or open PRs only when the user asks.
