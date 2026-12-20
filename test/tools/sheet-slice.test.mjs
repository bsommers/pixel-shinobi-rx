import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyBackground, detectFrames, footPivot, downscale, hardenAlpha, mergeTo, runs, crop, rimOutline } from '../../tools/sprites/sheet-slice.mjs';

/** Black w x h image; rects painted with an opaque colour. */
function canvas(w, h, rects = [], rgb = [200, 60, 60]) {
  const data = new Uint8Array(w * h * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  for (const [x, y, rw, rh, c = rgb] of rects) for (let yy = y; yy < y + rh; yy++) for (let xx = x; xx < x + rw; xx++) data.set([...c, 255], (yy * w + xx) * 4);
  return { w, h, data };
}
const alpha = (img, x, y) => img.data[(y * img.w + x) * 4 + 3];

test('keyBackground clears border-connected black but keeps enclosed dark pixels', () => {
  const img = canvas(10, 10, [[2, 2, 6, 6], [4, 4, 2, 2, [3, 3, 3]], [0, 9, 1, 1, [8, 8, 8]]]);
  keyBackground(img, { tol: 10 });
  assert.equal(alpha(img, 0, 0), 0);
  assert.equal(alpha(img, 0, 9), 0, 'near-black noise on the border is keyed');
  assert.equal(alpha(img, 4, 4), 255, 'dark outline inside the figure stays');
  assert.equal(alpha(img, 2, 2), 255);
});

test('runs and mergeTo: stray specks join the nearest frame', () => {
  assert.deepEqual(runs([0, 1, 1, 0, 0, 1, 0]), [[1, 2], [5, 5]]);
  assert.deepEqual(mergeTo([[0, 9], [20, 29], [31, 32], [50, 59]], 3), [[0, 9], [20, 32], [50, 59]]);
});

test('detectFrames handles uneven rows (no uniform grid) and trims each frame', () => {
  // 2x2: row 1 is taller and dips below the uniform half-height line; a speck sits next to frame 4.
  const img = keyBackground(canvas(40, 40, [[2, 2, 6, 21], [22, 4, 8, 19], [3, 26, 5, 10], [24, 25, 6, 12], [31, 30, 1, 1]]));
  const f = detectFrames(img, { rows: 2, cols: 2 });
  assert.deepEqual(f, [{ x: 2, y: 2, w: 6, h: 21 }, { x: 22, y: 4, w: 8, h: 19 }, { x: 3, y: 26, w: 5, h: 10 }, { x: 24, y: 25, w: 8, h: 12 }]);
  assert.throws(() => detectFrames(img, { rows: 3, cols: 2 }), /row bands/);
});

test('footPivot centres on the stance, ignoring a long blade higher up', () => {
  // legs at x 10-11 and 18-19 (bottom), a blade sticking far right at the top
  const img = keyBackground(canvas(40, 30, [[10, 20, 2, 8], [18, 20, 2, 8], [10, 10, 10, 10], [20, 12, 18, 1]]));
  const [f] = detectFrames(img, { rows: 1, cols: 1 });
  const p = footPivot(img, f);
  assert.equal(p.y, f.h);
  assert.equal(p.x + f.x, 15);
});

test('downscale averages with premultiplied alpha (no black fringe), hardenAlpha snaps edges', () => {
  const img = keyBackground(canvas(4, 4, [[0, 0, 2, 4, [200, 100, 50]]].map((r) => [r[0] + 1, r[1], r[2], r[3], r[4]])));
  const s = downscale(crop(img, { x: 0, y: 0, w: 4, h: 4 }), 0.5);
  assert.equal(s.w, 2);
  assert.deepEqual([...s.data.subarray(0, 4)], [200, 100, 50, 128], 'half-covered pixel keeps full colour, half alpha');
  hardenAlpha(s);
  assert.equal(s.data[3], 255);
  assert.equal(s.data[7], 255);
});

test('rimOutline pads by 1px and rings the silhouette (4-neighbours only)', () => {
  const img = keyBackground(canvas(5, 5, [[2, 2, 1, 1]]));
  const r = rimOutline(img, [1, 2, 3]);
  assert.deepEqual([r.w, r.h], [7, 7]);
  const at = (x, y) => [...r.data.subarray((y * 7 + x) * 4, (y * 7 + x) * 4 + 4)];
  assert.deepEqual(at(3, 3), [200, 60, 60, 255], 'the pixel itself moved by +1,+1');
  for (const [x, y] of [[2, 3], [4, 3], [3, 2], [3, 4]]) assert.deepEqual(at(x, y), [1, 2, 3, 255]);
  assert.equal(at(2, 2)[3], 0, 'diagonals stay clear');
});
