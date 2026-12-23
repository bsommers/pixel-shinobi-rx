# Plan: an easier Level 1, the barrel tower and the mallet (2026-12-22)

Playtest feedback: Level 1 is too hard, the game is a bit dull, and it needs an enemy at the top of a stack rolling
barrels down, plus a tool you swing to smash them. The mechanic (a thrower at the top of zig-zag tiers, a timed smashing
power-up) is a genre staple; everything here is original to this game: a ninja-world brute, sake casks, a wooden mallet.

## Decisions (defaults; change any of them)

| Topic | Decision |
|---|---|
| Thrower | **The Cask Brute** (entity kind `brute`): a big bare-chested ruffian on the top tier. Every `every` s (3.2 on medium) he hoists a cask overhead (a 0.6 s telegraph), then rolls it at 4 tiles/s. 4 hp; the katana hurts him for 1, the mallet for 2, and a hit while he lifts knocks the cask away. Killing him stops the casks (+500). He wakes when Neo is within `wake` tiles (40, so casks are rolling before Neo arrives). |
| Casks | Iron-banded sake casks (`s.barrels`). They roll along a floor, fall off its end, turn back after a fall of 2+ rows (a 1-row step-off keeps them going), and break on a wall or after 20 s. Touching one costs 1 hp. The katana glances off them; jumping clean over one is +100 (`vault`). At most 6 at once. |
| The tower | Four solid stone storeys 4 rows apart: 3 rows of headroom (room to hop a cask) and too high to jump (a jump is 2.9 rows). Each storey is climbed by a 2-tile chimney at alternate ends with a 2-step stair in it, which is exactly where the casks drop, so you weave up through them. The exit gate is at the top tier's far end, past the Brute. Level 1 grew 8 rows of rock on top (4 for the tower, 4 so the top tier sits below the HUD on screen). |
| Mallet | A pickup (`m` tile) at the tower foot. For 10 s the attack button swings a big mallet instead of the katana: no energy cost, reach 1.9, low enough to catch casks. A smashed cask is +200; a guard or the Brute takes 2. It is drawn in Neo's hands (blinking in its last 2 s) and a HUD bar shows the time left. |
| Level 1, easier | Neo gets 7 hp (was 5); guards 2 hp (were 3) and a little slower; the spike-moat ledges are wider with shorter gaps; one more red vial; the gate guard and the gate wisp go (the tower replaces the old exit hall). |
| Where | Level 1 only for now (as its finale). The entity is reusable, so later stages can get towers once this one is judged. |
| Difficulty | `every` is now scaled by the tier (easy 1.2x slower, insane 0.7x), along with hp, speed (cask speed) and count. |

## What changed on the way (2026-12-22)
- One-way tiers 2 rows apart let Neo hop straight up through the whole tower and skip the casks. Then solid tiers 3 rows apart left
  only 0.3 tiles of jump headroom, so a cask could not be hopped at all. 4 rows apart, with stairs in the chimneys, is what works.
- The bot's nav field ignores gravity, so the policy learned two rules: climb when the route goes up and there is headroom, and
  walk onto a 1-tile step beside it first. Botplay: 10/10 on every tier; the bare policy clears size 1 and size 2.

## Steps
1. (done) Sim: `src/sim/barrels.js` (brute, casks, mallet swing), wired into `game.js`; `TUNING.brute`, `TUNING.mallet`. Tests.
2. (done) Level 1 rebuild in `tools/levels/build-level01.mjs`; the `m` tile in the legend; bot handles casks, the mallet and the Brute; botplay at every tier.
3. (done) Render (Brute rig, casks, mallet, HUD bar), SFX (`throw`, `smash`, `vault`, `mallet`), docs.
