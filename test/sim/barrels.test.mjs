// The barrel tower (src/sim/barrels.js) wired into the sim: the Cask Brute's throws, how casks roll, fall and turn,
// the hits, the vault bonus, the mallet pickup and swing, and the level 1 tower itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { initState, step, createGame } from '../../src/sim/game.js';
import { parseLevel, validateLevel } from '../../src/levels/level.js';
import { DT, TUNING } from '../../src/core/defs.js';
import { LEVEL01 } from '../../src/levels/level01.js';
import { applyDifficulty } from '../../src/levels/difficulty.js';
import { createBot } from '../../src/sim/autopilot.js';

const K = TUNING.brute, C = TUNING.cask, M = TUNING.mallet;
// a 40-wide room: a one-way tier at row 5 over x 4..33 (the Brute's, open at its left end), the floor surface at y 8, exit at x 37.5
const row = (fill) => '#' + fill.padEnd(38, '.') + '#';
const ROWS = ['#'.repeat(40), row(''), row(''), row(''), row(''), row('...' + '='.repeat(30)), row(''),
  row('.'.repeat(36) + 'D'), row('.N' + '.'.repeat(34) + 'D'), '#'.repeat(40), '#'.repeat(40)];
// rows 7/8 hold the gate; the floor is row 9, so feet rest at y 9 and the tier's surface is y 5
const LVL = (extra = {}, more = []) => ({ id: 't', tiles: ROWS, entities: [{ kind: 'brute', x: 30, y: 5, hp: 4, speed: 4.5, every: 2, dir: -1, wake: 40, ...extra }, ...more] });
function setup(extra, more) { const level = LVL(extra, more), map = parseLevel(level); return { map, s: initState(level, map, 1) }; }
const tick = (map, s, input = {}, n = 1) => { const ev = []; for (let i = 0; i < n && !s.outcome; i++) ev.push(...step(map, s, DT, input)); return ev; };
const secs = (t) => Math.ceil(t / DT);

test('brute entities and the m tile validate; one brute per entity whatever its count', () => {
  assert.deepEqual(validateLevel(LVL()), { ok: true, errors: [] });
  const { s } = setup({ count: 3 });
  assert.equal(s.brutes.length, 1);
  assert.deepEqual(parseLevel({ tiles: ['#####', '#Nm.D', '#####'] }).pickups.map((k) => k.kind), ['mallet']);
});

test('he sleeps until Neo is within wake range, then lifts (the telegraph) and throws a cask', () => {
  const { map, s } = setup({ wake: 10 }); const b = s.brutes[0];
  tick(map, s, {}, 30);
  assert.equal(b.state, 'idle');
  s.player.x = 22;
  tick(map, s, {}, secs(K.first) + 2);
  assert.equal(b.state, 'lift');
  const ev = tick(map, s, {}, secs(K.lift) + 1);
  assert.ok(ev.includes('throw'));
  assert.equal(s.barrels.length, 1);
  assert.ok(s.barrels[0].vx < 0 && s.barrels[0].x < b.x, 'rolled toward his facing');
});

test('a cask rolls off the end of its tier, falls, and turns back when it lands', () => {
  const { map, s } = setup();
  s.player.x = 36; // out of the way
  tick(map, s, {}, secs(K.first + K.lift) + 2);
  const c = s.barrels[0];
  assert.equal(c.dir, -1);
  let fell = false;
  for (let i = 0; i < secs(10) && s.barrels.includes(c); i++) { tick(map, s); if (!c.ground) fell = true; if (fell && c.ground) break; }
  assert.ok(fell, 'it left the tier');
  assert.ok(Math.abs(c.y - 9) < 1e-6, 'landed on the floor, y=' + c.y);
  assert.equal(c.dir, 1, 'and turned back');
});

test('a cask breaks on a wall, and casks are capped', () => {
  const { map, s } = setup();
  s.barrels.push({ x: 3, y: 9, vx: -4.5, vy: 0, dir: -1, speed: 4.5, ground: true, air: 0, rot: 0, life: 20, vaulted: false, id: 99 });
  tick(map, s, {}, 40);
  assert.ok(!s.barrels.some((c) => c.id === 99));
  const t = setup({ every: 0.5 });
  t.s.player.x = 36;
  let most = 0; for (let i = 0; i < secs(30); i++) { tick(t.map, t.s); most = Math.max(most, t.s.barrels.length); }
  assert.ok(most <= C.max, 'at most ' + C.max + ', saw ' + most);
});

test('a cask hurts on touch; the katana glances off it; a clean jump over it scores a vault', () => {
  const { map, s } = setup({ wake: 0 });
  const cask = (x) => ({ x, y: 9, vx: -4.5, vy: 0, dir: -1, speed: 4.5, ground: true, air: 0, rot: 0, life: 20, vaulted: false, id: 7 });
  s.barrels.push(cask(4));
  const hp0 = s.player.hp;
  tick(map, s, {}, 30);
  assert.equal(s.player.hp, hp0 - 1);
  const k = setup({ wake: 0 });
  k.s.barrels.push(cask(4)); k.s.player.face = 1;
  tick(k.map, k.s, { attack: true }, 6);
  assert.equal(k.s.barrels.length, 1, 'the katana does not break a cask');
  const v = setup({ wake: 0 });
  v.s.barrels.push(cask(6));
  const ev = []; for (let i = 0; i < 80; i++) ev.push(...tick(v.map, v.s, { jump: i >= 22 && i < 40 })); // take off when it is ~1.8 tiles away
  assert.ok(ev.includes('vault'), 'vaulted');
  assert.equal(v.s.player.hp, hp0);
});

test('the mallet pickup arms Neo for its duration; its swing smashes casks for free', () => {
  const level = { id: 'm', tiles: ['#'.repeat(20), '#' + '.'.repeat(17) + 'D#', '#Nm' + '.'.repeat(15) + 'D#', '#'.repeat(20)], entities: [] };
  const map = parseLevel(level), s = initState(level, map, 1);
  const ev = tick(map, s, { dx: 1 }, 10);
  assert.ok(ev.includes('mallet'));
  assert.ok(s.player.mallet > M.dur - 0.3);
  s.player.vx = 0;
  s.barrels.push({ x: s.player.x + 1.2, y: 3, vx: -4.5, vy: 0, dir: -1, speed: 4.5, ground: true, air: 0, rot: 0, life: 20, vaulted: false, id: 1 });
  const e0 = s.player.energy, score0 = s.score;
  const sw = tick(map, s, { attack: true }, secs(M.to) + 1);
  assert.ok(sw.includes('swing') && sw.includes('smash'), sw.join(','));
  assert.equal(s.barrels.length, 0);
  assert.ok(s.score >= score0 + C.smash);
  assert.ok(s.player.energy >= e0, 'no energy cost');
  tick(map, s, {}, secs(M.dur));
  assert.equal(s.player.mallet, 0, 'it runs out');
});

test('the brute takes 1 from the katana and 2 from the mallet; a hit while lifting drops the cask; he dies for points', () => {
  const { map, s } = setup({ wake: 40 }); const b = s.brutes[0];
  s.player.x = 28.8; s.player.y = 5; s.player.face = 1;
  tick(map, s, {}, secs(K.first) + 2);
  assert.equal(b.state, 'lift');
  tick(map, s, { attack: true }, 10);
  assert.equal(b.hp, 3); assert.equal(b.state, 'rest', 'the throw was knocked away');
  s.player.mallet = 5; s.player.atkCd = 0; s.player.y = 5;
  tick(map, s, {}, 20);
  const score0 = s.score;
  tick(map, s, { attack: true }, secs(M.to) + 1);
  assert.equal(b.hp, 1);
  tick(map, s, {}, secs(M.cooldown + 0.2)); s.player.y = 5;
  const ev = tick(map, s, { attack: true }, secs(M.to) + 1);
  assert.ok(b.dead && ev.includes('kill'));
  assert.ok(s.score >= score0 + K.score);
});

test('difficulty scales the throw interval; the level 1 tower validates and the bot climbs it on every tier', () => {
  assert.equal(applyDifficulty(LVL(), 'easy').entities[0].every, 2 * 1.2);
  assert.equal(applyDifficulty(LVL(), 'insane').entities[0].every, 2 * 0.7);
  assert.deepEqual(validateLevel(LEVEL01), { ok: true, errors: [] });
  assert.equal(LEVEL01.playerHp, 7);
  for (const d of ['easy', 'insane']) {
    const g = createGame({ seed: 2, level: applyDifficulty(LEVEL01, d) }), bot = createBot({ skill: 1, seed: 2 });
    let thrown = 0;
    for (let i = 0; i < secs(90) && !g.outcome; i++) { g.update(DT, bot.decide(g)); thrown = Math.max(thrown, g.snapshot().barrels.length); }
    assert.equal(g.outcome?.win, true, d + ' ' + JSON.stringify(g.outcome));
    assert.ok(thrown > 0, 'the brute was throwing');
  }
});
