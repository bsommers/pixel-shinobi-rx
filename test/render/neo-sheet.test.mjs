import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NEO_SHEET, NEO_SHEET_PNG } from '../../src/render/neo-sheet.data.js';
import { pickNeoFrame, createNeoSheet, usedPotion, POTION_DUR } from '../../src/render/neo-sheet.js';
import { TUNING as T } from '../../src/core/defs.js';

const manifest = JSON.parse(readFileSync(new URL('../../assets/neo-sheet.manifest.json', import.meta.url), 'utf8'));

test('generated data: 20 frames inside the atlas, pivots on each frame bottom', () => {
  const { atlas, frames } = NEO_SHEET;
  assert.equal(frames.length, 20);
  for (const [i, f] of frames.entries()) {
    assert.ok(f.x >= 0 && f.y >= 0 && f.x + f.w <= atlas.w && f.y + f.h <= atlas.h, `frame ${i} outside atlas`);
    assert.ok(f.px >= 0 && f.px <= f.w, `frame ${i} pivot x`);
    assert.equal(f.py, f.h - 1, `frame ${i} pivot is on the feet (the rim row sinks into the ground)`);
    assert.ok(f.h >= 48 && f.h <= 80, `frame ${i} height ${f.h} out of the 2-tile range`);
  }
});

test('generated data matches the manifest and the embedded PNG size', () => {
  assert.deepEqual(NEO_SHEET.frames, manifest.frames);
  assert.deepEqual(NEO_SHEET.atlas, manifest.atlas);
  const png = Buffer.from(NEO_SHEET_PNG.split(',')[1], 'base64');
  assert.equal(png.toString('latin1', 1, 4), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [NEO_SHEET.atlas.w, NEO_SHEET.atlas.h]);
});

test('every anim references real frames', () => {
  for (const [n, a] of Object.entries(NEO_SHEET.anims)) for (const i of a.frames) assert.ok(i >= 0 && i < 20, `${n}: ${i}`);
});

test('idle stands are stable: pivots stay within a few px of the frame centre line', () => {
  const [a, b] = NEO_SHEET.anims.idle.frames.map((i) => NEO_SHEET.frames[i]);
  assert.ok(Math.abs(a.px / a.w - b.px / b.w) < 0.1);
});

test('pickNeoFrame: attack follows swing progress, then state anims', () => {
  const atk = (k) => pickNeoFrame({ atk: k * T.slash.dur, vy: 0 }, 'run', 0);
  assert.deepEqual([0, 0.25, 0.5, 0.75, 0.999].map(atk), [10, 11, 12, 13, 14]);
  assert.equal(pickNeoFrame({ atk: -1, vy: -3 }, 'jump', 0), 7);
  assert.equal(pickNeoFrame({ atk: -1, vy: 3 }, 'jump', 0), 9);
  assert.equal(pickNeoFrame({ atk: -1 }, 'stun', 0), 17);
  assert.deepEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5].map((t) => pickNeoFrame({ atk: -1 }, 'run', t)), [5, 6, 7, 8, 9, 5]);
  assert.deepEqual([0, 0.6].map((t) => pickNeoFrame({ atk: -1 }, 'idle', t)), [0, 1]);
});

test('createNeoSheet without Image (Node) reports not ready and draws nothing', () => {
  const s = createNeoSheet();
  assert.equal(s.ready, false);
  assert.equal(s.draw(null, {}, 'idle', 0, 0, 0, 1), false);
});

test('potion: a vial count drop starts the golden-item pose (15 raise, 16 cast); attack still wins', () => {
  assert.equal(usedPotion(null, { red: 0, blue: 1 }), false);
  assert.equal(usedPotion({ red: 1, blue: 1 }, { red: 0, blue: 1 }), true);
  assert.equal(usedPotion({ red: 1, blue: 1 }, { red: 1, blue: 0 }), true);
  assert.equal(usedPotion({ red: 1, blue: 1 }, { red: 2, blue: 1 }), false, 'a pickup is not a use');
  const p = { atk: -1, vy: 0 };
  assert.equal(pickNeoFrame(p, 'run', 0, 0), 15);
  assert.equal(pickNeoFrame(p, 'idle', 0, POTION_DUR * 0.75), 16);
  assert.equal(pickNeoFrame(p, 'idle', 0, POTION_DUR), 0, 'pose ends');
  assert.equal(pickNeoFrame({ atk: 0, vy: 0 }, 'idle', 0, 0), 10);
});

test('frames 18-19: victory pose when the level is won, crouch when Down is held standing', () => {
  assert.equal(pickNeoFrame({ atk: -1, win: true }, 'idle', 0), 18);
  assert.equal(pickNeoFrame({ atk: 0.1, win: true }, 'idle', 0), 18, 'victory beats a slash in flight');
  assert.equal(pickNeoFrame({ atk: -1, crouch: true }, 'idle', 0), 19);
  assert.equal(pickNeoFrame({ atk: 0, crouch: true }, 'idle', 0), 10, 'slashing from a crouch shows the slash');
  assert.equal(pickNeoFrame({ atk: -1, crouch: true }, 'idle', 0, 0), 15, 'potion beats crouch');
});
