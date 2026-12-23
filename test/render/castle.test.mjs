// The castle painter (src/render/castle.js) in Node, exactly as the browser builds it; and a pin on the Stone Ruins pixels.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { paintLevel, torches } from '../../src/render/tiles.js';
import { paintSky, paintMoon } from '../../src/render/castle.js';
import { parseLevel } from '../../src/levels/level.js';
import { LEVEL01 } from '../../src/levels/level01.js';
import { LEVEL02 } from '../../src/levels/level02.js';
import { TILE_PX } from '../../src/core/defs.js';

test('castle layer covers every pixel of level02 opaquely and is deterministic', () => {
  const map = parseLevel(LEVEL02), a = paintLevel(map), b = paintLevel(map);
  assert.equal(a.w, map.W * TILE_PX); assert.equal(a.h, map.H * TILE_PX);
  for (let i = 3; i < a.rgba.length; i += 4) if (a.rgba[i] !== 255) assert.fail('transparent pixel at ' + (i - 3) / 4);
  assert.deepEqual(a.rgba, b.rgba);
});

test('with {sky: false} open sky stays transparent (the renderer scrolls its own sky) and solid tiles stay opaque', () => {
  const map = parseLevel(LEVEL02), p = paintLevel(map, { sky: false }), alpha = (c, r) => p.rgba[((r * TILE_PX + 8) * p.w + c * TILE_PX + 8) * 4 + 3];
  assert.equal(alpha(5, 1), 0, 'sky tile');
  assert.equal(alpha(5, 15), 255, 'rampart');
  assert.deepEqual(paintLevel(map, { sky: false }).rgba, p.rgba);
});

test('walkable tops read: rampart edge brighter than the rock below; red torii and paper lanterns are painted', () => {
  const map = parseLevel(LEVEL02), p = paintLevel(map), px = (x, y) => [...p.rgba.slice((y * p.w + x) * 4, (y * p.w + x) * 4 + 3)];
  const lum = (x, y) => px(x, y).reduce((a, b) => a + b, 0), x = 20 * TILE_PX + 5, top = 9 * TILE_PX + 1;
  assert.ok(lum(x, top) > lum(x, top + 3 * TILE_PX), 'top edge highlight');
  let red = 0; for (let i = 0; i < p.rgba.length; i += 4) if (p.rgba[i] > 180 && p.rgba[i + 1] < 90 && p.rgba[i + 2] < 70) red++;
  assert.ok(red > 500, 'vermilion torii pixels present');
});

test('castle lanterns are listed for the light pass; sky and moon are deterministic', () => {
  assert.equal(torches(parseLevel(LEVEL02)).length, LEVEL02.tiles.join('').split('T').length - 1);
  assert.deepEqual(paintSky(300, 288).rgba, paintSky(300, 288).rgba);
  const sky = paintSky(300, 288); for (let i = 3; i < sky.rgba.length; i += 4) if (sky.rgba[i] !== 255) assert.fail('sky is opaque');
  const moon = paintMoon(); assert.equal(moon.w, 48); assert.equal(moon.rgba[3], 0, 'moon corners are transparent');
});

test('Stone Ruins pixels are unchanged by the castle work (pinned hash of the level01 layer)', () => {
  const p = paintLevel(parseLevel(LEVEL01));
  assert.equal(createHash('sha256').update(p.rgba).digest('hex'), 'd4faf1c2abfb3233eedacac2083884daa87bc7025f8f2bc89d7fb0b1f5067239');
  // re-pinned 2026-12-22: level 1 was rebuilt with the barrel tower (docs/plans/barrel-tower.md)
});
