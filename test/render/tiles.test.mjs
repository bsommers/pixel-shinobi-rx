// The static level layer and the cast are built in Node exactly as the browser builds them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { paintLevel, torches } from '../../src/render/tiles.js';
import { buildCast } from '../../src/render/sprites.js';
import { parseLevel } from '../../src/levels/level.js';
import { LEVEL01 } from '../../src/levels/level01.js';
import { TILE_PX } from '../../src/core/defs.js';

test('paintLevel covers every pixel of level01 opaquely and is deterministic', () => {
  const map = parseLevel(LEVEL01), a = paintLevel(map), b = paintLevel(map);
  assert.equal(a.w, map.W * TILE_PX); assert.equal(a.h, map.H * TILE_PX);
  for (let i = 3; i < a.rgba.length; i += 4) if (a.rgba[i] !== 255) assert.fail('transparent pixel at ' + (i - 3) / 4);
  assert.deepEqual(a.rgba, b.rgba);
});

test('walkable stone tops are lit: brighter than the rock below them', () => {
  const map = parseLevel(LEVEL01), p = paintLevel(map), lum = (x, y) => { const i = (y * p.w + x) * 4; return p.rgba[i] + p.rgba[i + 1] + p.rgba[i + 2]; };
  const x = 20 * TILE_PX + 5, top = 17 * TILE_PX + 1;                // upper terrace surface at column 20 (row 17: level 1 grew 8 rows on top)
  assert.ok(lum(x, top) > lum(x, top + 3 * TILE_PX), 'top edge highlight');
});

test('every torch in level01 is listed for the light pass; the cast has Neo and the guard in both facings', () => {
  assert.equal(torches(parseLevel(LEVEL01)).length, LEVEL01.tiles.join('').split('T').length - 1);
  const cast = buildCast();
  for (const id of ['neo', 'guard']) for (const f of ['right', 'left']) assert.ok(cast[id][f].idle.length > 0 && cast[id][f].run.length > 0, id + f);
});
