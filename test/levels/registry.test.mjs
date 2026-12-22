// Level registry and progression order (src/levels/index.js), the R roof tile, and the castle and bamboo levels' data.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LEVELS, levelById, nextLevel } from '../../src/levels/index.js';
import { LEVEL02 } from '../../src/levels/level02.js';
import { LEVEL03 } from '../../src/levels/level03.js';
import { LEVEL04 } from '../../src/levels/level04.js';
import { parseLevel, validateLevel, TILE_LEGEND } from '../../src/levels/level.js';
import { createGame } from '../../src/sim/game.js';
import { applySize } from '../../src/levels/size.js';
import { DT } from '../../src/core/defs.js';

test('registry: ordered list, lookup by id, next stage after a win', () => {
  assert.deepEqual(LEVELS.map((l) => l.id), ['level01', 'level02', 'level03', 'level04', 'level05']);
  assert.equal(levelById('level02'), LEVEL02); assert.equal(levelById('level03'), LEVEL03);
  assert.equal(levelById('nope'), null);
  assert.equal(nextLevel('level01').id, 'level02');
  assert.equal(nextLevel(LEVELS[0]).id, 'level02', 'accepts a level object too');
  assert.equal(nextLevel('level02').id, 'level03');
  assert.equal(nextLevel('level03').id, 'level04');
  assert.equal(nextLevel('level04').id, 'level05');
  assert.equal(nextLevel('level05'), null, 'no stage after the last');
  assert.deepEqual(LEVELS.filter((l) => l.final).map((l) => l.id), ['level05'], 'only the last stage is final');
  assert.equal(nextLevel('nope'), null);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length);
});

test('R (kawara roof) is a one-way tile like =, never solid', () => {
  assert.ok('R' in TILE_LEGEND);
  const m = parseLevel({ tiles: ['#####', '#.R.#', '#N=.D', '#####'] });
  assert.equal(m.oneway(2, 1), true); assert.equal(m.solid(2, 1), false);
  assert.equal(m.oneway(2, 2), true); assert.equal(m.oneway(1, 1), false);
  assert.equal(m.biome, 'stone-ruins'); assert.equal(parseLevel(LEVEL02).biome, 'castle-night');
});

test('Neo stands on a roof (R) and can jump up through it from below', () => {
  const lvl = (rows) => ({ id: 't', tiles: rows, entities: [] });
  // spawn on the roof: feet rest on its top edge (y = 2)
  const top = createGame({ level: lvl(['#######', '#.....#', '#.N...#', '#.RR..#', '#.....#', '#....D#', '#######']) });
  for (let i = 0; i < 60; i++) top.update(DT, { dx: 0 });
  assert.equal(top.snapshot().player.y, 3, 'spawn is the tile below N, so the roof row 3 holds the feet');
  // under the roof, 2 tiles below: a full jump ends on top of it
  const under = createGame({ level: lvl(['#######', '#.....#', '#.....#', '#.....#', '#.RR..#', '#.N...#', '#######', '#....D#', '#######']) });
  for (let i = 0; i < 90; i++) under.update(DT, { dx: 0.0, jump: i < 30 });
  const y = under.snapshot().player.y;
  assert.equal(y, 4, 'feet on top of the roof (row 4), not back on the floor (row 6)');
});

test('level02.json and level02.js are the same data and the level validates', () => {
  const json = JSON.parse(fs.readFileSync(new URL('../../src/levels/level02.json', import.meta.url), 'utf8'));
  assert.deepEqual(JSON.parse(JSON.stringify(LEVEL02)), json);
  assert.deepEqual(validateLevel(json), { ok: true, errors: [] });
  assert.equal(json.biome, 'castle-night');
  const rows = json.tiles; assert.ok(rows.every((r) => r.length === rows[0].length));
  assert.ok(rows.join('').includes('R') && rows.join('').includes('='), 'roofs and a bridge');
  assert.equal(rows[0].replaceAll('#', '').replaceAll(' ', ''), '', 'outdoor: the top row is open sky between the end walls');
});

test('level02 chains with the size transform (end walls, one spawn, one gate)', () => {
  const big = applySize(LEVEL02, 2), t = big.tiles.join('');
  assert.equal((t.match(/N/g) ?? []).length, 1); assert.equal(validateLevel(big).ok, true);
  assert.equal(big.tiles[0].length, 2 * (LEVEL02.tiles[0].length - 2) + 2);
});

test('level02 is clearable: the lookahead bot wins >=8/10 seeds, the beeline bot (skill 0) does not win them all', async () => {
  const { createBot } = await import('../../src/sim/autopilot.js');
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const wins = (skill) => seeds.filter((seed) => {
    const g = createGame({ seed, level: LEVEL02 }), bot = createBot({ skill, seed });
    for (let i = 0; i < 90 / DT && !g.outcome; i++) g.update(DT, bot.decide(g));
    return g.outcome?.win;
  }).length;
  assert.ok(wins(1) >= 8, 'skill 1 clears >=80%');
  assert.ok(wins(0) < 10, 'skill 0 does not clear everything');
});

test('level03.json and level03.js are the same data and the level validates', () => {
  const json = JSON.parse(fs.readFileSync(new URL('../../src/levels/level03.json', import.meta.url), 'utf8'));
  assert.deepEqual(JSON.parse(JSON.stringify(LEVEL03)), json);
  assert.deepEqual(validateLevel(json), { ok: true, errors: [] });
  assert.equal(json.biome, 'bamboo-night'); assert.equal(parseLevel(LEVEL03).biome, 'bamboo-night');
  const rows = json.tiles, all = rows.join(''); assert.ok(rows.every((r) => r.length === rows[0].length));
  assert.ok(all.includes('R') && all.includes('=') && all.includes('^') && all.includes('I'), 'shrine roofs, walkways, stakes, torii');
  assert.equal(rows[0].replaceAll('#', '').replaceAll(' ', ''), '', 'outdoor: the top row is open grove between the end walls');
});

test('level03 chains with the size transform (end walls, one spawn, one gate)', () => {
  const big = applySize(LEVEL03, 2), t = big.tiles.join('');
  assert.equal((t.match(/N/g) ?? []).length, 1); assert.equal(validateLevel(big).ok, true);
  assert.equal(big.tiles[0].length, 2 * (LEVEL03.tiles[0].length - 2) + 2);
});

test('level03 is clearable: the lookahead bot wins >=8/10 seeds, the beeline bot (skill 0) does not win them all', async () => {
  const { createBot } = await import('../../src/sim/autopilot.js');
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const wins = (skill) => seeds.filter((seed) => {
    const g = createGame({ seed, level: LEVEL03 }), bot = createBot({ skill, seed });
    for (let i = 0; i < 90 / DT && !g.outcome; i++) g.update(DT, bot.decide(g));
    return g.outcome?.win;
  }).length;
  assert.ok(wins(1) >= 8, 'skill 1 clears >=80%');
  assert.ok(wins(0) < 10, 'skill 0 does not clear everything');
});

test('level04.json and level04.js are the same data, the level validates, and its water is two rows deep on a stone bed', () => {
  const json = JSON.parse(fs.readFileSync(new URL('../../src/levels/level04.json', import.meta.url), 'utf8'));
  assert.deepEqual(JSON.parse(JSON.stringify(LEVEL04)), json);
  assert.deepEqual(validateLevel(json), { ok: true, errors: [] });
  assert.equal(parseLevel(LEVEL04).biome, 'swamp-night');
  const rows = json.tiles; assert.ok(rows.every((r) => r.length === rows[0].length));
  assert.equal(rows[0].replaceAll('#', '').replaceAll(' ', ''), '', 'outdoor: the top row is open sky between the end walls');
  for (let c = 0; c < rows[0].length; c++) if (rows[14][c] === '^') { assert.equal(rows[15][c], '^', `col ${c}`); assert.equal(rows[16][c], '#', `col ${c}`); assert.equal(rows[13][c], ' ', `col ${c}`); }
  assert.ok(rows.join('').includes('=') && rows.join('').includes('R'), 'boardwalks and a shrine roof');
});

test('level04 chains with the size transform (end walls, one spawn, one gate)', () => {
  const big = applySize(LEVEL04, 2), t = big.tiles.join('');
  assert.equal((t.match(/N/g) ?? []).length, 1); assert.equal(validateLevel(big).ok, true);
});

test('level04 is clearable: the lookahead bot wins >=8/10 seeds, the beeline bot (skill 0) does not win them all', async () => {
  const { createBot } = await import('../../src/sim/autopilot.js');
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const wins = (skill) => seeds.filter((seed) => {
    const g = createGame({ seed, level: LEVEL04 }), bot = createBot({ skill, seed });
    for (let i = 0; i < 90 / DT && !g.outcome; i++) g.update(DT, bot.decide(g));
    return g.outcome?.win;
  }).length;
  assert.ok(wins(1) >= 8, 'skill 1 clears >=80%');
  assert.ok(wins(0) < 10, 'skill 0 does not clear everything');
});
