// Level size = pure transform of a LevelDef; 1x is the identity. Two shapes are understood:
//   generic     width/height, top-level {x,y} points (player, goal, ...) and entities[{x,y,count?}] are multiplied by k, and each entity's
//               count is multiplied by k too (more floor => more of everything; a missing count counts as 1). No entities => clone + stamp.
//   MicroMaze   tiles+waves+registers (detected by shape): every tile becomes a k x k block, see examples/micromaze-transforms.js.
//   tile strip  tiles[] without waves (Pixel Shinobi Rx platformer levels): the level is chained k times left to right (the shared
//               side walls removed, spawn N kept in the first copy, exit D in the last), entities copied per segment. Jump
//               distances stay fair, which scaling tiles up would break.
import { isMicroMaze, microMazeSize } from './examples/micromaze-transforms.js';

export const SIZES = Object.freeze([1, 2, 3]);
export const SIZE_SCORE = Object.freeze({ 1: 1, 2: 1.5, 3: 2 });

export function normalizeSize(s) {
  const n = Number(s);
  return SIZES.includes(n) ? n : 1;
}

const isPt = (o) => o && typeof o === 'object' && typeof o.x === 'number' && typeof o.y === 'number';

export function applySize(level, size) {
  const k = normalizeSize(size);
  const out = structuredClone(level);
  if (k === 1) return out;
  if (isMicroMaze(out)) microMazeSize(level, out, k);
  else if (isTileStrip(out)) chainStrip(out, k);
  else if (out && typeof out === 'object') {
    for (const key of ['width', 'height']) if (typeof out[key] === 'number') out[key] *= k;
    for (const [key, v] of Object.entries(out)) if (key !== 'entities' && isPt(v)) { v.x *= k; v.y *= k; }
    for (const e of Array.isArray(out.entities) ? out.entities : []) {
      if (!isPt(e)) continue;
      e.x *= k; e.y *= k;
      e.count = (typeof e.count === 'number' ? e.count : 1) * k;
    }
  }
  if (out && typeof out === 'object') out.size = k;
  return out;
}

/** A Pixel Shinobi Rx tile level (src/levels/level.js): string rows with one spawn N and an exit D. Other "tiles" keys are left alone. */
const isTileStrip = (l) => Array.isArray(l?.tiles) && l.tiles.length > 0 && l.tiles.every((r) => typeof r === 'string')
  && (l.tiles.join('').match(/N/g) ?? []).length === 1 && l.tiles.some((r) => r.includes('D'));

function chainStrip(out, k) {
  const W = out.tiles[0].length, step = W - 2;
  out.tiles = out.tiles.map((row) => {
    let s = '';
    for (let i = 0; i < k; i++) {
      let seg = row.slice(i === 0 ? 0 : 1, i === k - 1 ? W : W - 1);
      if (i > 0) seg = seg.replace(/N/g, '.');
      if (i < k - 1) seg = seg.replace(/D/g, '.');
      s += seg;
    }
    return s;
  });
  const ents = Array.isArray(out.entities) ? out.entities : [];
  out.entities = [];
  for (let i = 0; i < k; i++) for (const e of ents) out.entities.push(isPt(e) ? { ...e, x: e.x + i * step } : e);
}
