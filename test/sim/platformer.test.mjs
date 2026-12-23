// Pixel Shinobi Rx sim mechanics on tiny synthetic tile levels (src/levels/level.js legend).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../src/sim/game.js';
import { policy } from '../../src/sim/autopilot.js';
import { DT, TUNING } from '../../src/core/defs.js';
import { LEVEL01 } from '../../src/levels/level01.js';
import { applySize } from '../../src/levels/size.js';
import { validateLevel, parseLevel } from '../../src/levels/level.js';
import fs from 'node:fs';

const room = (rows, entities = [], extra = {}) => ({ id: 't', tiles: rows, entities, ...extra });
const run = (g, input, secs) => { for (let i = 0; i < secs / DT && !g.outcome; i++) g.update(DT, typeof input === 'function' ? input(g) : input); return g.snapshot(); };

const FLAT = [
  '##############',
  '#............#',
  '#............#',
  '#..........D.#',
  '#.N........D.#',
  '##############',
  '##############',
];

test('level01.json and level01.js are the same data and the level validates', () => {
  const json = JSON.parse(fs.readFileSync(new URL('../../src/levels/level01.json', import.meta.url), 'utf8'));
  assert.deepEqual(JSON.parse(JSON.stringify(LEVEL01)), json);
  assert.deepEqual(validateLevel(json), { ok: true, errors: [] });
});

test('validateLevel rejects unknown tiles, ragged rows, missing spawn/exit and unknown kinds', () => {
  const v = validateLevel({ tiles: ['#?#', '##'], entities: [{ kind: 'dragon', x: 1, y: 1 }] });
  assert.equal(v.ok, false);
  for (const m of [/unknown tiles/, /length 2/, /exactly one N/, /exit gate D/, /dragon/]) assert.ok(v.errors.some((e) => m.test(e)), m);
});

test('Neo runs to the exit on flat ground and wins', () => {
  const g = createGame({ level: room(FLAT) });
  const s = run(g, { dx: 1 }, 5);
  assert.equal(s.outcome?.win, true);
});

test('stairs: 1-tile risers are climbed by walking; a 2-tile wall needs a jump', () => {
  const stairs = room(['########', '#......#', '#....D.#', '#...SD.#', '#.NSSS.#', '########']);
  assert.equal(run(createGame({ level: stairs }), { dx: 1 }, 3).outcome?.win, true);
  const wall = room(['########', '#......#', '#......#', '#..#.D.#', '#.N#.D.#', '########']);
  assert.equal(run(createGame({ level: wall }), { dx: 1 }, 3).outcome, null, 'walking cannot pass a 2-tile wall');
  assert.equal(run(createGame({ level: wall }), { dx: 1, jump: true }, 3).outcome?.win, true);
});

test('spikes hurt and send Neo back to the last safe ground; running into them repeatedly kills', () => {
  const g = createGame({ level: room(['###########', '#.........#', '#.........#', '#.......D.#', '#.N.....D.#', '###..######', '###^^######', '###########']) });
  const hp0 = g.snapshot().player.hp;
  let s = g.snapshot();
  for (let i = 0; i < 120 && s.player.hp === hp0; i++) { g.update(DT, { dx: 1 }); s = g.snapshot(); }
  assert.ok(s.player.hp <= hp0 - TUNING.spikeDamage, 'spikes cost hp: ' + s.player.hp);
  assert.ok(Math.abs(s.player.y - 5) < 1e-6 && s.player.x < 3, 'respawned on the ledge before the pit: ' + JSON.stringify(s.player));
  assert.equal(run(g, { dx: 1 }, 10).outcome?.reason, 'dead');
});

test('stealth: a slash from behind an unaware guard is an instant takedown', () => {
  const level = room(FLAT, [{ kind: 'guard', x: 5, y: 5, hp: 3, speed: 0.001, range: 5 }]);
  for (let seed = 1; seed < 30; seed++) {
    const g = createGame({ seed, level });
    if (g.snapshot().enemies[0].face !== 1) continue; // need the guard facing away (right) from Neo (left of it)
    run(g, { dx: 1 }, 0.1);
    const s = run(g, { attack: true }, 0.3);
    assert.equal(s.takedowns, 1, JSON.stringify(s.enemies[0]));
    assert.equal(s.enemies[0].dead, true);
    return;
  }
  assert.fail('no seed put the guard facing away');
});

test('an alerted guard winds up, then strikes for 1 hp; standing still in reach gets you hit', () => {
  const g = createGame({ seed: 2, level: room(FLAT, [{ kind: 'guard', x: 3.3, y: 5, hp: 3, speed: 2, range: 5 }]) });
  const hp0 = g.snapshot().player.hp;
  let sawWindup = false;
  for (let i = 0; i < 90; i++) { g.update(DT, {}); if (g.snapshot().enemies[0].state === 'windup') sawWindup = true; }
  assert.ok(sawWindup, 'telegraphs before striking');
  assert.equal(g.snapshot().player.hp, hp0 - 1);
});

test('frontal fight: three slashes kill a 3 hp guard and build a combo', () => {
  const g = createGame({ seed: 3, level: room(FLAT, [{ kind: 'guard', x: 4.2, y: 5, hp: 3, speed: 0.001, range: 0 }]) });
  run(g, (gg) => ({ attack: true, dx: gg.snapshot().player.x < 3.4 ? 1 : 0 }), 2);
  const s = g.snapshot();
  assert.equal(s.kills, 1);
  assert.ok(s.score > 0);
});

test('slashes cost energy; the blue vial refills it, the red vial heals (edge-triggered)', () => {
  const g = createGame({ level: room(FLAT) });
  g.update(DT, { attack: true });
  const e1 = g.snapshot().player.energy;
  assert.ok(e1 < TUNING.energyMax);
  g.update(DT, { mana: true }); g.update(DT, { mana: true });
  const s = g.snapshot().player;
  assert.equal(s.energy, TUNING.energyMax); assert.equal(s.blue, 0);
  assert.equal(s.red, 1);
  g.update(DT, { heal: true }); // full hp: the red vial is not wasted
  assert.equal(g.snapshot().player.red, 1);
});

test('wisps drift in their column and hurt on touch', () => {
  const g = createGame({ seed: 1, level: room(FLAT, [{ kind: 'wisp', x: 2.5, y: 4.2, range: 0.01, speed: 0.01 }]) });
  g.update(DT, {});
  assert.equal(g.snapshot().player.hp, TUNING.playerHp - 1);
});

test('size 2 chains the level: one spawn, one exit, twice the guards, and the policy still clears it', () => {
  const big = applySize(LEVEL01, 2);
  assert.equal(validateLevel(big).ok, true, validateLevel(big).errors.join('; '));
  const m = parseLevel(big), m1 = parseLevel(LEVEL01);
  assert.equal(m.W, 2 * m1.W - 2);
  assert.equal(big.entities.length, 2 * LEVEL01.entities.length);
  assert.ok(m.goal.x > m1.W);
  const g = createGame({ seed: 1, level: big });
  assert.equal(run(g, policy, 90).outcome?.win, true);
});

test('nav field decreases toward the exit along level01 and is finite on the floor', () => {
  const g = createGame({ seed: 1 });
  const a = g.nav(3.5, 21), b = g.nav(20, 17), c = g.nav(60, 21); // level 1 grew 8 rows on top for the barrel tower
  assert.ok(a > b && b > c && c > 0, [a, b, c].join(' '));
});

test('snapshot.crouch: Down held while standing still on the ground, never in the air or while running', async () => {
  const { createGame, DEFAULT_LEVEL } = await import('../../src/sim/game.js');
  const g = createGame({ seed: 1, level: DEFAULT_LEVEL });
  assert.equal(run(g, {}, 0.5).player.crouch, false);
  assert.equal(run(g, { dy: 1 }, 0.2).player.crouch, true);
  assert.equal(run(g, { dy: 1, dx: 1 }, 0.2).player.crouch, false);
  assert.equal(run(g, { dy: 1, jump: true }, 0.1).player.crouch, false);
});
