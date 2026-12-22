# Plan: the final boss (Level 5-1: Moonlit Keep): 2026-12-21

The specs (`../raw-specs/pixel-shinobi-rx-game/`) don't mention a boss, so this design is ours. It reuses the castle biome and its painter, and adds one new entity kind.

## Decisions (these are defaults; the user can change them)

- **Order:** Level 5-1 comes after Level 4-1 and is the last stage (`final: true`). `?level=level05` jumps there.
- **Place:** the keep roof of the castle, at night (`biome: 'castle-night'`, so the castle painter needs no changes). A short approach with two guards and a stair leads to a walled rooftop arena with two kawara-roof ledges you can dodge onto. The exit gate sits at the far end of the arena.
- **The boss: the Iron Oni**, an original armoured warlord in a horned red mask. Entity kind `boss` (`hp`, `speed`, `arena: [dx0, dx1]`, relative to its x), so `applyDifficulty` scales its hp and speed like any other entity. It is drawn 1.45 times the size of the rig, with 16 hp on medium.
- **Moves.** Each attack has a telegraph: he goes still and flashes red, with a "!" over his head.
  - *Cut* (close): a wide sweep (reach 2) after a 0.5 s windup. Back off or jump.
  - *Dash* (far): a low lunge across the arena, about 1.3 tiles tall, so you can jump over it. When he hits the arena wall he is **staggered** for about 1.1 s. That is the opening, and slashes then deal double damage.
  - *Leap* (phase 2, under 2/3 hp): he jumps at you and slams down, sending a shockwave along the floor both ways. Jump it, or stand on a roof ledge.
  - *Spin*: three hits in a row outside a stagger, and he spins out of the flurry after a short 0.3 s windup, hitting both sides but low (jump it). This stops you from just standing next to him and slashing.
  - *Phase 3* (under 1/3 hp): shorter windups, faster moves, and two wisps start circling the arena.
- **No contact damage** except from the dash and the shockwave, so standing next to him is fair. Slashes deal 1 damage (2 while he's staggered), and he does not flinch out of an attack (super armour). A takedown from behind doesn't work on him.
- **The arena locks** once he wakes: Neo can't leave until he falls. Without the lock you could walk past a staggered boss, and in a size-2 run the first boss would then seal the last gate forever.
- **The gate stays sealed** until every boss is dead. Iron bars are drawn over it and the exit glow is off. Beating him scores +2000.
- **Ending:** winning the final stage shows an ending screen in place of STAGE CLEAR: THE END, a short epilogue, your stats and "R: play again".
- **Audio:** new events `roar`, `bosshit`, `slam`, `bossdown`, each with an SFX, and a boss theme (`BOSS_THEME`, fast taiko, E in-scale). A level can name its own music (`music: 'boss'`), which overrides the biome theme.
- **Bot:** in the arena the policy goes for the boss rather than the exit, and its look-ahead score rewards damage dealt. The verify bar (80% over 5 seeds) applies as it does for every level.

## Steps (all done)

1. Sim: `src/sim/boss.js` (create, step, take a hit, shockwaves); `game.js` wires it in (`boss` kind, the sealed gate, snapshot `bosses`/`waves`). `ENTITY_KINDS` gets `boss`. Tests in `test/sim/boss.test.mjs`.
2. Level: `tools/levels/build-level05.mjs` writes `src/levels/level05.{json,js}`, plus a registry entry and tests.
3. Bot: the policy and score changes; botplay clears level05 on every difficulty.
4. Render: the Oni rig (character-kit), boss hp bar, telegraph, dash trail, shockwaves, sealed gate, ending banner. Screenshots.
5. Audio: SFX, `BOSS_THEME`, `music` override in `parseLevel`/`main.js`.
6. Gates (build host), docs (ARCHITECTURE, README, CHECKPOINT, HANDOFF).
