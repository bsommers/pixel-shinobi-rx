// The swamp painter (src/render/swamp.js) in Node, exactly as the browser builds it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { paintLevel, torches } from '../../src/render/tiles.js';
import { paintSky, lanterns } from '../../src/render/swamp.js';
import { parseLevel } from '../../src/levels/level.js';
import { LEVEL04 } from '../../src/levels/level04.js';
import { TILE_PX } from '../../src/core/defs.js';

const sha = (p) => createHash('sha256').update(p.rgba).digest('hex');

test('swamp layer covers every pixel of level04 opaquely and is deterministic', () => {
  const map = parseLevel(LEVEL04), a = paintLevel(map);
  assert.equal(a.w, map.W * TILE_PX); assert.equal(a.h, map.H * TILE_PX);
  for (let i = 3; i < a.rgba.length; i += 4) if (a.rgba[i] !== 255) assert.fail('transparent pixel at ' + (i - 3) / 4);
  assert.equal(sha(a), sha(paintLevel(map)));
});

test('with {sky: false} the open swamp is mostly transparent (willows and reeds aside) and water is opaque', () => {
  const map = parseLevel(LEVEL04), p = paintLevel(map, { sky: false });
  let open = 0, clear = 0;
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.at(c, r) === ' ') for (let y = 0; y < TILE_PX; y++) for (let x = 0; x < TILE_PX; x++) {
    open++; if (p.rgba[((r * TILE_PX + y) * p.w + c * TILE_PX + x) * 4 + 3] === 0) clear++;
  }
  assert.ok(clear / open > 0.7 && clear / open < 0.995, `open swamp ${Math.round(clear / open * 100)}% transparent`);
  const c = LEVEL04.tiles[14].indexOf('^');
  assert.equal(p.rgba[((14 * TILE_PX + 8) * p.w + c * TILE_PX + 8) * 4 + 3], 255, 'water');
});

test('the water surface is lighter than the deep row below it (the hazard reads)', () => {
  const map = parseLevel(LEVEL04), p = paintLevel(map), c = LEVEL04.tiles[14].indexOf('^');
  const lum = (x, y) => { const i = (y * p.w + x) * 4; return p.rgba[i] + p.rgba[i + 1] + p.rgba[i + 2]; };
  assert.ok(lum(c * TILE_PX + 6, 14 * TILE_PX) > lum(c * TILE_PX + 6, 15 * TILE_PX + 8));
});

test('braziers on stone burn (flame: true); hanging lanterns only glow; every T is listed; the sky is deterministic', () => {
  const map = parseLevel(LEVEL04), list = lanterns(map);
  assert.equal(torches(map).length, LEVEL04.tiles.join('').split('T').length - 1);
  assert.ok(list.some((t) => t.flame) && list.some((t) => !t.flame));
  for (const t of list) assert.equal(!!t.flame, map.solid(Math.floor(t.x), Math.floor(t.y) + 1));
  assert.equal(sha(paintSky(300, 288)), sha(paintSky(300, 288)));
});
