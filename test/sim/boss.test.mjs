// The Iron Oni (src/sim/boss.js) wired into the sim (src/sim/game.js): waking, the sealed gate, the moves, damage and the death.
import test from 'node:test';
import assert from 'node:assert/strict';
import { initState, step, createGame } from '../../src/sim/game.js';
import { parseLevel, validateLevel } from '../../src/levels/level.js';
import { bossBox } from '../../src/sim/boss.js';
import { DT, TUNING } from '../../src/core/defs.js';
import { LEVEL05 } from '../../src/levels/level05.js';
import { applyDifficulty } from '../../src/levels/difficulty.js';
import { applySize } from '../../src/levels/size.js';
import fs from 'node:fs';

const B = TUNING.boss;
// a 40-wide room: spawn at x 2.5, floor surface y 8, exit at x 37.5; the boss at x 30 owns x 10..36
const ROWS = ['#'.repeat(40), ...Array.from({ length: 5 }, () => '#' + '.'.repeat(38) + '#'),
  '#' + '.'.repeat(36) + 'D.#', '#.N' + '.'.repeat(34) + 'D.#', '#'.repeat(40), '#'.repeat(40)];
const LVL = (hp = 4, extra = {}) => ({ id: 't', tiles: ROWS, entities: [{ kind: 'boss', x: 30, y: 8, hp, speed: 2.6, arena: [-20, 6], ...extra }] });
function setup(hp) { const level = LVL(hp), map = parseLevel(level); return { map, s: initState(level, map, 1) }; }
const tick = (map, s, input = {}, n = 1) => { const ev = []; for (let i = 0; i < n && !s.outcome; i++) ev.push(...step(map, s, DT, input)); return ev; };

test('boss entities validate and parse into s.bosses with an arena relative to x', () => {
  assert.deepEqual(validateLevel(LVL()), { ok: true, errors: [] });
  const { s } = setup();
  assert.equal(s.bosses.length, 1);
  assert.deepEqual([s.bosses[0].a0, s.bosses[0].a1, s.bosses[0].state], [10, 36, 'sleep']);
});

test('he sleeps until Neo walks into his arena, then roars and stalks', () => {
  const { map, s } = setup(); const b = s.bosses[0];
  tick(map, s, {}, 120);
  assert.equal(b.state, 'sleep');
  s.player.x = 14;
  const ev = tick(map, s, {}, 2);
  assert.ok(ev.includes('roar')); assert.equal(b.state, 'roar');
  tick(map, s, {}, Math.ceil(B.roar / DT) + 2);
  assert.equal(b.state, 'stalk');
  assert.ok(b.vx < 0, 'walks toward Neo');
});

test('the gate stays sealed while he lives, and opens when he falls', () => {
  const { map, s } = setup(1);
  s.player.x = map.goal.x; s.player.y = 8;
  tick(map, s, {}, 2);
  assert.equal(s.outcome, null, 'standing in the gate does not win');
  assert.equal(createGame({ level: LVL() }).snapshot().sealed, true);
  const b = s.bosses[0]; b.state = 'stalk'; s.player.x = b.x - 1; s.player.face = 1;
  const ev = tick(map, s, { attack: true }, 12);
  assert.ok(ev.includes('bosshit') && ev.includes('bossdown'), ev.join());
  assert.equal(b.dead, true);
  s.player.x = map.goal.x;
  tick(map, s, {}, 2);
  assert.equal(s.outcome?.win, true);
});

test('a slash deals 1, or 2 while he is staggered; three in a row outside a stagger make him spin', () => {
  const { map, s } = setup(20); const b = s.bosses[0];
  const swing = () => { s.player.atkT = -1; s.player.atkCd = 0; s.player.energy = 100; tick(map, s, { attack: true }, 12); };
  b.state = 'stagger'; b.timer = 5; s.player.x = b.x - 1; s.player.face = 1;
  swing(); assert.equal(b.hp, 18);
  b.state = 'recover'; b.timer = 5;
  swing(); swing(); assert.equal(b.hp, 16); assert.equal(b.state, 'recover');
  swing(); assert.equal(b.hp, 15); assert.equal(b.state, 'windup'); assert.equal(b.move, 'spin');
});

test('the dash is low: it hits a standing Neo but passes under a jumping one, and staggers him at the arena wall', () => {
  const hitBy = (airborne) => {
    const { map, s } = setup(); const b = s.bosses[0];
    b.state = 'windup'; b.move = 'dash'; b.timer = 0; b.face = -1; s.player.x = 24;
    if (airborne) { s.player.y = 8 - 1.6; s.player.vy = -0.01; s.player.ground = false; }
    const hp0 = s.player.hp;
    for (let i = 0; i < 30; i++) { if (airborne) { s.player.y = 8 - 1.6; s.player.vy = 0; } tick(map, s, {}, 1); }
    return hp0 - s.player.hp;
  };
  assert.equal(hitBy(false), 1);
  assert.equal(hitBy(true), 0);
  const { map, s } = setup(); const b = s.bosses[0];
  b.state = 'windup'; b.move = 'dash'; b.timer = 0; b.face = -1; b.x = 20; s.player.x = 3; // outside the arena: nothing to hit on the way
  const ev = [];
  for (let i = 0; i < 120 && b.state !== 'stagger'; i++) ev.push(...tick(map, s, {}, 1));
  assert.equal(b.state, 'stagger'); assert.ok(ev.includes('slam'));
  assert.ok(Math.abs(b.x - (b.a0 + B.w / 2)) < 1e-9, 'stopped at the arena edge: ' + b.x);
});

test('the leap lands near Neo and sends a shockwave each way that a jump clears', () => {
  const { map, s } = setup(); const b = s.bosses[0];
  b.state = 'windup'; b.move = 'leap'; b.timer = 0; s.player.x = 24;
  let ev = [];
  for (let i = 0; i < 90 && !ev.includes('slam'); i++) ev = tick(map, s, {}, 1);
  assert.ok(ev.includes('slam'));
  assert.ok(Math.abs(b.x - 24) < 1, 'landed near Neo: ' + b.x);
  assert.equal(s.waves.length, 2);
  assert.deepEqual(s.waves.map((w) => w.dir).sort(), [-1, 1]);
  // a wave reaching a standing Neo hurts; one reaching a Neo in the air does not
  const wave = (air) => {
    const { map: m, s: t } = setup(); t.waves.push({ x: 12, y: 8, dir: -1, a0: 10, a1: 36 }); t.player.x = 11;
    const hp0 = t.player.hp;
    for (let i = 0; i < 20; i++) { if (air) { t.player.y = 8 - 1; t.player.vy = 0; } step(m, t, DT, {}); }
    return hp0 - t.player.hp;
  };
  assert.equal(wave(false), 1); assert.equal(wave(true), 0);
});

test('phase 3 wakes two arena wisps, and they vanish with him', () => {
  const { map, s } = setup(6); const b = s.bosses[0];
  const w0 = s.wisps.length;
  b.state = 'stalk'; s.player.x = b.x - 1; s.player.face = 1;
  for (let k = 0; k < 3; k++) { s.player.atkT = -1; s.player.atkCd = 0; s.player.energy = 100; tick(map, s, { attack: true }, 12); b.state = 'stagger'; b.timer = 5; }
  assert.equal(b.phase, 3); assert.equal(s.wisps.length, w0 + 2);
  b.hp = 1; s.player.atkT = -1; s.player.atkCd = 0; tick(map, s, { attack: true }, 12);
  assert.equal(b.dead, true); assert.equal(s.wisps.length, w0);
});

test('bossBox: full height normally, dashH while dashing', () => {
  const box = (state) => bossBox({ x: 5, y: 8, state });
  assert.deepEqual(box('stalk'), [5 - B.w / 2, 5 + B.w / 2, 8 - B.h, 8]);
  assert.equal(box('dash')[2], 8 - B.dashH);
  assert.ok(B.dashH < (TUNING.jumpV ** 2) / (2 * TUNING.gravity) - 0.5, 'a full jump clears the dash');
});

test('level05: data twin, validates, final + boss music, difficulty scales the boss, size 2 has a boss per segment', () => {
  const json = JSON.parse(fs.readFileSync(new URL('../../src/levels/level05.json', import.meta.url), 'utf8'));
  assert.deepEqual(JSON.parse(JSON.stringify(LEVEL05)), json);
  assert.deepEqual(validateLevel(json), { ok: true, errors: [] });
  const m = parseLevel(LEVEL05);
  assert.equal(m.final, true); assert.equal(m.music, 'boss'); assert.equal(m.biome, 'castle-night');
  const boss = (l) => l.entities.find((e) => e.kind === 'boss');
  assert.ok(boss(applyDifficulty(LEVEL05, 'insane')).hp > boss(LEVEL05).hp);
  const s2 = createGame({ level: applySize(LEVEL05, 2) }).snapshot();
  const arenas = s2.enemies.filter((e) => e.kind === 'boss').map((e) => [e.a0, e.a1]);
  assert.equal(arenas.length, 2); assert.ok(arenas[1][0] > arenas[0][1], 'each copy keeps its own arena: ' + JSON.stringify(arenas));
});

test('a woken boss locks his arena: Neo cannot walk out until he falls', () => {
  const { map, s } = setup(1); const b = s.bosses[0];
  s.player.x = 14; tick(map, s, {}, 2);
  assert.notEqual(b.state, 'sleep');
  tick(map, s, { dx: -1 }, 120);
  assert.ok(Math.abs(s.player.x - (b.a0 + TUNING.bodyW / 2)) < 1e-9, 'held at the arena edge: ' + s.player.x);
  b.hp = 0; b.dead = true;
  tick(map, s, { dx: -1 }, 60);
  assert.ok(s.player.x < b.a0, 'free once he is dead: ' + s.player.x);
});
