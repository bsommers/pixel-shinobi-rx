// The bamboo painter (src/render/bamboo.js) in Node, exactly as the browser builds it; and pins on the castle pixels it must not disturb.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { paintLevel, torches } from '../../src/render/tiles.js';
import { paintSky, paintMoon } from '../../src/render/bamboo.js';
import * as castle from '../../src/render/castle.js';
import { parseLevel } from '../../src/levels/level.js';
import { LEVEL02 } from '../../src/levels/level02.js';
import { LEVEL03 } from '../../src/levels/level03.js';
import { TILE_PX } from '../../src/core/defs.js';

const sha = (p) => createHash('sha256').update(p.rgba).digest('hex');

test('bamboo layer covers every pixel of level03 opaquely and is deterministic', () => {
  const map = parseLevel(LEVEL03), a = paintLevel(map), b = paintLevel(map);
  assert.equal(a.w, map.W * TILE_PX); assert.equal(a.h, map.H * TILE_PX);
  for (let i = 3; i < a.rgba.length; i += 4) if (a.rgba[i] !== 255) assert.fail('transparent pixel at ' + (i - 3) / 4);
  assert.equal(sha(a), sha(b));
});

test('with {sky: false} the open grove is mostly transparent (canes aside) and terrace stone stays opaque', () => {
  const map = parseLevel(LEVEL03), p = paintLevel(map, { sky: false });
  let open = 0, clear = 0;
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.at(c, r) === ' ') for (let y = 0; y < TILE_PX; y++) for (let x = 0; x < TILE_PX; x++) {
    open++; if (p.rgba[((r * TILE_PX + y) * p.w + c * TILE_PX + x) * 4 + 3] === 0) clear++;
  }
  assert.ok(clear / open > 0.7, `open grove ${Math.round(clear / open * 100)}% transparent`);
  assert.ok(clear / open < 0.99, 'near bamboo canes are painted into the grove');
  assert.equal(p.rgba[((15 * TILE_PX + 8) * p.w + 20 * TILE_PX + 8) * 4 + 3], 255, 'terrace');
});

test('walkable tops read: the mossy terrace edge is lighter than deep stone; torii red and bamboo green are present', () => {
  const p = paintLevel(parseLevel(LEVEL03)), lum = (x, y) => { const i = (y * p.w + x) * 4; return p.rgba[i] + p.rgba[i + 1] + p.rgba[i + 2]; };
  const x = 24 * TILE_PX + 5, top = 9 * TILE_PX + 1;
  assert.ok(lum(x, top) > lum(x, top + 4 * TILE_PX), 'top edge highlight');
  let red = 0, green = 0;
  for (let i = 0; i < p.rgba.length; i += 4) {
    const [r, g, b] = [p.rgba[i], p.rgba[i + 1], p.rgba[i + 2]];
    if (r > 170 && g < 90 && b < 70) red++;
    if (g > r + 20 && g > b + 20) green++;
  }
  assert.ok(red > 300, 'vermilion torii pixels present'); assert.ok(green > 5000, 'moss and bamboo present');
});

test('bamboo lanterns are listed for the light pass; sky and moon are deterministic and opaque', () => {
  assert.equal(torches(parseLevel(LEVEL03)).length, LEVEL03.tiles.join('').split('T').length - 1);
  const sky = paintSky(300, 288); assert.equal(sha(sky), sha(paintSky(300, 288)));
  for (let i = 3; i < sky.rgba.length; i += 4) if (sky.rgba[i] !== 255) assert.fail('sky is opaque');
  assert.equal(paintMoon().w, 48);
});

test('castle pixels are unchanged by the bamboo work (pinned hashes of the level02 layer and its sky)', () => {
  assert.equal(sha(paintLevel(parseLevel(LEVEL02))), 'f54cc2522c7756338e1739c59b4415826e4042a39026b04891719f896862c95d');
  assert.equal(sha(castle.paintSky(400, 288)), 'fef2ddc3229b4670bbf4f1f015fdc5947c49baf6f1c568a124fe9546c011effb');
});

test('bamboo pixels are pinned (level03 layer and its sky), so swamp work that reuses the bamboo painters cannot drift them', () => {
  assert.equal(sha(paintLevel(parseLevel(LEVEL03))), '45288ac63dd21aa92ac5efa2cff2c0fd0986d0ca0f3787b0b39740526861508c');
  assert.equal(sha(paintSky(400, 288)), '6c22a2761d1d8589d60ffe1e7846546cf5982ae960a542697b166b207554f1ab');
});
