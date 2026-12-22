// Procedural Ancient Bamboo Forest (night) art, Level 3-1: mossy stone terraces with roots, crumbling ruin walls, rope walkways,
// small shrines with mossy roofs, torii, stone and paper lanterns, sharpened bamboo stakes, and bamboo stalks rising from the terraces.
// Painted once into a PixBuf at 16 px per tile. Node-safe (test/render/bamboo.test.mjs). The tile legend is the shared one
// (src/levels/level.js); this file only decides how each char LOOKS in the 'bamboo-night' biome. Open grove (' ') is transparent in
// the front layer except for the near bamboo stalks; paintSky() is the parallax backdrop draw.js scrolls slower than the level.
import { PixBuf, hash2, shade, mix } from '../kits/art-kit/index.js';
import { TILE_PX as S } from '../core/defs.js';
import { paintMoon } from './castle.js';
// The terrace, ruin, walkway, railing, roof, torii, nuki, lantern and gate painters are exported for src/render/swamp.js (the same mossy ruins).

export { paintMoon };

const tone = (c, d) => shade(c, 1 + d);
const ROCK = '#66707a', ROCK_HI = '#a9b4b4', ROCK_LO = '#3d454e', MORTAR = '#161c20', EDGE = '#070b0e';
const MOSS = '#5d8f45', MOSS_HI = '#8cbf5a', MOSS_LO = '#365c34', ROOT = '#4a3428', ROOT_HI = '#6e5038';
const RUIN = '#323b44', RUIN_LO = '#1d242b', RUIN_MORTAR = '#11161b';
const WOOD = '#7a5236', WOOD_HI = '#a8774e', WOOD_LO = '#3e2a1e', ROPE = '#c9a66b', ROPE_LO = '#7d6440';
const SHINGLE = '#3d3a32', SHINGLE_HI = '#6b8c4a', SHINGLE_LO = '#1e1d1a';
const TORII = '#c8452f', TORII_HI = '#e8735a', TORII_LO = '#7a2420', TORII_BLACK = '#15121a';
const PAPER = '#ff9c3e', PAPER_HI = '#ffe4a0', PAPER_LO = '#c4561e', LAMP = '#ffd27a';
const CANE = '#3f7a3a', CANE_HI = '#7cb85a', CANE_LO = '#1f4423', NODE = '#a8c97a', LEAF = '#2f6a34', LEAF_HI = '#5c9a48';
const STAKE = '#9db86a', STAKE_LO = '#5c7a3a', STAKE_TIP = '#e8e2b0', PIT = '#060b0c';

const SKY_TOP = '#040c14', SKY_MID = '#0f2430', SKY_LOW = '#2a4a52';

/** Depth of the rock below the surface: deep stone is darker so the walkable top reads. */
function depth(map, c, r) {
  for (let d = 1; d <= 3; d++) for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) if (!map.solid(c + dc, r + dr)) return d - 1;
  return 3;
}

/** Terrace stone: large weathered blocks (two courses per tile), a lit mossy top, cracks, moss creeping down the joints. */
export function terrace(p, x0, y0, map, c, r, steps) {
  const open = (dc, dr) => !map.solid(c + dc, r + dr);
  const tint = -depth(map, c, r) * 0.13 + (steps ? 0.04 : 0);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const wx = x0 + x, wy = y0 + y, course = Math.floor(wy / 8), bx = wx + (course % 2) * 9, blk = Math.floor(bx / 18);
    const mortar = wy % 8 === 7 || bx % 18 === 17;
    let k = mortar ? MORTAR : tone(ROCK, (hash2(blk, course, 7) - 0.5) * 0.24 + tint);
    if (!mortar) {
      if (wy % 8 === 0 || bx % 18 === 0) k = tone(k, 0.12);
      else if (wy % 8 === 6) k = tone(k, -0.16);
      if (hash2(wx, wy, 11) < 0.035) k = ROCK_LO;
      const cdir = hash2(blk, course, 20) < 0.5 ? 1 : -1, cx0 = 3 + Math.floor(hash2(blk, course, 21) * 11);
      const crack = hash2(blk, course, 19) < 0.1 && (wy % 8) < 2 + Math.floor(hash2(blk, course, 22) * 5) && (bx % 18) === cx0 + Math.round(cdir * (wy % 8) * 0.6);
      if (crack) k = MORTAR;
      if (hash2(blk, course, 23) < 0.3 && wy % 8 >= 4 && hash2(wx, wy, 13) < 0.25) k = mix(k, MOSS_LO, 0.7); // moss patch
    }
    if (open(0, -1) && y < 3) k = y === 0 ? MOSS_LO : y === 1 ? (hash2(wx, 1, 3) < 0.5 ? MOSS_HI : MOSS) : (hash2(wx, 2, 5) < 0.55 ? MOSS : ROCK_HI);
    if (steps && !mortar && y % 8 === 0 && !(open(0, -1) && y < 3)) k = ROCK_HI;
    if (open(-1, 0) && x === 0) k = EDGE;
    if (open(1, 0) && x === S - 1) k = EDGE;
    if (open(0, 1) && y === S - 1) k = EDGE;
    p.set(wx, wy, k);
  }
  if (open(0, -1)) for (let x = 0; x < S; x++) if (hash2(x0 + x, y0, 33) < 0.28) p.set(x0 + x, y0 - 1, hash2(x0 + x, y0, 34) < 0.5 ? MOSS : MOSS_HI); // grass tufts
  if ((open(-1, 0) || open(1, 0)) && hash2(c, r, 41) < 0.35) roots(p, x0 + (open(-1, 0) ? 0 : S - 1), y0 + 2, open(-1, 0) ? -1 : 1);
}

/** Gnarled roots trailing over a terrace edge. */
function roots(p, x, y, dir) {
  let cx = x, cy = y;
  for (let i = 0; i < 12; i++) {
    p.set(cx, cy, i % 3 ? ROOT : ROOT_HI);
    cy++; if (hash2(x, y + i, 7) < 0.4) cx += dir * (hash2(x, i, 9) < 0.5 ? 1 : 0);
  }
}

/** Ruin wall backdrop: dark, crumbling blocks with vines; under a shrine roof it is the shrine's wooden body instead. */
export function ruin(p, x0, y0, map, c, r) {
  if (shrineBody(map, c, r)) return shrine(p, x0, y0, map, c, r);
  const top = map.at(c, r - 1) === ' ';
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const wx = x0 + x, wy = y0 + y, course = Math.floor(wy / 6), bx = wx + (course % 2) * 5, blk = Math.floor(bx / 11);
    if (top && y < 5 && y < Math.floor(hash2(blk, r, 3) * 6)) continue;                         // broken, uneven top
    const mortar = wy % 6 === 5 || bx % 11 === 10;
    let k = mortar ? RUIN_MORTAR : tone(RUIN, (hash2(blk, course, 5) - 0.5) * 0.25);
    if (!mortar && wy % 6 === 0) k = tone(k, 0.1);
    if (hash2(Math.floor(wx / 3), 1, 17) < 0.12 && hash2(wx, wy, 19) < 0.7) k = mix(k, MOSS_LO, 0.8); // hanging vines
    p.set(wx, wy, k);
  }
}

/** Is this '.' tile part of a shrine body (a roof R somewhere straight above, with only '.' between)? */
function shrineBody(map, c, r) {
  for (let y = r - 1; y >= 0; y--) { const ch = map.at(c, y); if (ch === 'R') return true; if (ch !== '.') return false; }
  return false;
}

/** Shrine body: dark wooden posts and planks, a lit lattice doorway in the middle, a stone footing. */
function shrine(p, x0, y0, map, c, r) {
  let l = c, rr = c; while (map.at(l - 1, r) === '.' && shrineBody(map, l - 1, r)) l--; while (map.at(rr + 1, r) === '.' && shrineBody(map, rr + 1, r)) rr++;
  const bottom = map.solid(c, r + 1), mid = (l + rr + 1) / 2 * S;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const wx = x0 + x, wy = y0 + y;
    let k = (wx % 6 === 0) ? WOOD_LO : tone(WOOD, (hash2(Math.floor(wx / 6), 3, 4) - 0.5) * 0.2 - 0.15);
    if ((c === l && x < 2) || (c === rr && x > S - 3)) k = WOOD_LO;                               // corner posts
    const door = Math.abs(wx + 0.5 - mid) < 6 && (bottom ? true : y > 6);
    if (door) k = (wx % 3 === 0 || wy % 3 === 0) ? WOOD_LO : mix(LAMP, PAPER, hash2(wx, wy, 2) * 0.4);
    if (bottom && y >= S - 3) k = y === S - 3 ? ROCK_HI : ROCK_LO;                                // stone footing
    p.set(wx, wy, k);
  }
}

/** Rope walkway: worn planks on a beam; posts and rope rails are drawn in the open tile above (railing()). */
export function walkway(p, x0, y0, map, c, r) {
  for (let x = 0; x < S; x++) {
    const wx = x0 + x, plank = Math.floor(wx / 4), seam = wx % 4 === 3;
    p.set(wx, y0, EDGE);
    p.set(wx, y0 + 1, seam ? WOOD_LO : tone(WOOD_HI, (hash2(plank, r, 2) - 0.5) * 0.2));
    p.set(wx, y0 + 2, seam ? WOOD_LO : tone(WOOD, (hash2(plank, r, 3) - 0.5) * 0.25));
    p.set(wx, y0 + 3, WOOD_LO);
    p.set(wx, y0 + 4, x % 8 < 2 ? WOOD_LO : EDGE);                                               // rope lashings on the beam
  }
  if (map.at(c, r + 1) === ' ' && (c + r) % 3 === 0) for (let i = 0; i < 9; i++) { p.set(x0 + 7, y0 + 5 + i, WOOD_LO); p.set(x0 + 8, y0 + 5 + i, WOOD); } // stilt
}
export function railing(p, x0, y0, wl, wr, c) { // drawn in the open tile above a walkway tile
  const post = (px) => { p.rect(x0 + px, y0 + 6, 2, 10, WOOD); p.vline(x0 + px, y0 + 6, 10, WOOD_HI); p.rect(x0 + px - 1, y0 + 5, 4, 1, WOOD_LO); };
  if (wl) post(1); if (wr) post(S - 3); if (!wl && !wr && c % 3 === 0) post(7);
  for (let x = 0; x < S; x++) { const sag = Math.round(Math.sin(((c * S + x) % 48) / 48 * Math.PI) * 2); p.set(x0 + x, y0 + 7 + sag, ROPE); p.set(x0 + x, y0 + 8 + sag, ROPE_LO); }
}

/** Mossy shrine roof: dark bark shingles under a moss blanket, a ridge highlight, an upswept tip at each end. */
export function roof(p, x0, y0, map, c, r) {
  const wl = map.at(c - 1, r) !== 'R', wr = map.at(c + 1, r) !== 'R';
  for (let x = 0; x < S; x++) {
    const wx = x0 + x;
    p.set(wx, y0, MOSS_HI); p.set(wx, y0 + 1, hash2(wx, r, 1) < 0.5 ? MOSS : MOSS_HI);
    for (let y = 2; y < 9; y++) {
      const course = Math.floor((y - 2) / 2), edge = (wx + course * 3) % 6 === 5;
      let k = edge ? SHINGLE_LO : tone(SHINGLE, (hash2(Math.floor((wx + course * 3) / 6), course + r * 4, 6) - 0.5) * 0.25);
      if (hash2(wx, y0 + y, 12) < 0.3 - y * 0.03) k = mix(k, MOSS_LO, 0.75);
      p.set(wx, y0 + y, k);
    }
    p.set(wx, y0 + 9, EDGE); p.set(wx, y0 + 10, x % 4 === 1 ? WOOD : EDGE);
  }
  if (wl) { p.vline(x0, y0 + 1, 9, EDGE); p.hline(x0, y0 - 1, 3, EDGE); p.set(x0, y0 - 2, EDGE); p.hline(x0 + 1, y0 - 1, 2, MOSS_HI); }
  if (wr) { p.vline(x0 + S - 1, y0 + 1, 9, EDGE); p.hline(x0 + S - 3, y0 - 1, 3, EDGE); p.set(x0 + S - 1, y0 - 2, EDGE); p.hline(x0 + S - 3, y0 - 1, 2, MOSS_HI); }
  if ((wl || wr) && map.at(c, r + 1) === ' ') {                                                  // a roof over open air stands on wooden stilts
    let e = r + 1; while (e < map.H && map.at(c, e) === ' ') e++;
    const px = x0 + (wl ? 3 : S - 5), len = (e - r) * S - 11;
    p.rect(px, y0 + 11, 2, len, WOOD); p.vline(px, y0 + 11, len, WOOD_HI);
  }
}

/** Torii marker: a row of I is the beam, a lone I a pillar; the crossbar is drawn in nuki(). */
export function torii(p, x0, y0, map, c, r) {
  const isI = (dc, dr) => map.at(c + dc, r + dr) === 'I', beam = isI(-1, 0) || isI(1, 0);
  if (beam) {
    const wl = !isI(-1, 0), wr = !isI(1, 0), ext = (wl ? 2 : 0) + (wr ? 2 : 0);
    p.rect(x0 - (wl ? 2 : 0), y0 + 3, S + ext, 3, TORII_BLACK); p.hline(x0 - (wl ? 2 : 0), y0 + 2, S + ext, '#2e2830');
    p.rect(x0, y0 + 6, S, 3, TORII); p.hline(x0, y0 + 6, S, TORII_HI); p.hline(x0, y0 + 8, S, TORII_LO);
    if (wl) p.rect(x0 + 5, y0 + 9, 5, 7, TORII); else if (wr) p.rect(x0 + 6, y0 + 9, 5, 7, TORII);
  } else {
    p.rect(x0 + 5, y0, 5, S, TORII); p.vline(x0 + 6, y0, S, TORII_HI); p.vline(x0 + 9, y0, S, TORII_LO);
    if (!isI(0, 1)) { p.rect(x0 + 4, y0 + 12, 7, 4, TORII_BLACK); for (let x = 4; x < 11; x++) if (hash2(x0 + x, y0, 8) < 0.4) p.set(x0 + x, y0 + 12, MOSS); }
  }
}
export function nuki(p, map) {
  for (let r = 0; r < map.H - 1; r++) for (let c = 0; c < map.W; c++) {
    if (map.at(c, r) !== 'I' || map.at(c - 1, r) === 'I' || map.at(c + 1, r) !== 'I') continue;
    let e = c; while (map.at(e + 1, r) === 'I') e++;
    const y = (r + 1) * S + 3, w = (e - c) * S + 1;
    p.rect(c * S + 7, y, w, 2, TORII); p.hline(c * S + 7, y, w, TORII_HI);
  }
}

/** Lantern: a stone toro when it stands on stone, else a paper lantern hanging from a bamboo pole. draw.js adds the warm glow. */
export function lantern(p, x0, y0, map, c, r) {
  if (map.solid(c, r + 1)) {
    p.rect(x0 + 5, y0 + 13, 7, 3, ROCK_LO); p.hline(x0 + 5, y0 + 13, 7, ROCK);                    // base
    p.rect(x0 + 7, y0 + 9, 3, 4, ROCK);                                                         // post
    p.rect(x0 + 5, y0 + 5, 7, 4, ROCK); p.rect(x0 + 7, y0 + 6, 3, 2, LAMP); p.set(x0 + 8, y0 + 6, '#fff2c0'); // fire box
    p.poly([[x0 + 3, y0 + 5], [x0 + 8, y0 + 1], [x0 + 13, y0 + 5]], ROCK_HI); p.hline(x0 + 3, y0 + 5, 11, ROCK_LO); // cap
    p.set(x0 + 8, y0, ROCK_HI); p.set(x0 + 4, y0 + 4, MOSS); p.set(x0 + 11, y0 + 4, MOSS);
    return;
  }
  p.rect(x0 + 2, y0, 2, S, CANE); p.vline(x0 + 2, y0, S, CANE_HI); p.hline(x0 + 2, y0 + 5, 2, NODE);  // bamboo pole
  p.hline(x0 + 3, y0 + 1, 7, WOOD_LO); p.vline(x0 + 9, y0 + 2, 2, ROPE_LO);                     // arm and cord
  for (let y = 4; y < 12; y++) {
    const k = (y - 7.5) / 4.2, half = Math.round(3.6 * Math.sqrt(Math.max(0, 1 - k * k)));
    for (let x = -half; x <= half; x++) p.set(x0 + 9 + x, y0 + y, Math.abs(x) === half && half > 1 ? PAPER_LO : y % 3 === 0 ? PAPER_LO : x < 0 ? PAPER : PAPER_HI);
  }
  p.hline(x0 + 7, y0 + 12, 5, TORII_BLACK);
}

/** Stake pit: a dark hollow full of sharpened bamboo, diagonal-cut tips catching the moonlight. */
function stakes(p, x0, y0) {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) p.set(x0 + x, y0 + y, mix(PIT, '#122a24', y / S * 0.6));
  for (let i = 0; i < 4; i++) {
    const cx = x0 + 1 + i * 4, h = 9 + Math.floor(hash2(x0 + i, y0, 4) * 4);
    for (let y = 0; y < h; y++) { const yy = y0 + S - 1 - y; p.set(cx, yy, STAKE); p.set(cx + 1, yy, y > h - 3 ? STAKE_TIP : STAKE_LO); if (y === 4) { p.set(cx, yy, NODE); p.set(cx + 1, yy, NODE); } }
    p.set(cx, y0 + S - h - 1, STAKE_TIP); p.set(cx, y0 + S - h, STAKE_TIP); p.set(cx + 1, y0 + S - h, '#fffbe0');
  }
}

/** Exit: a mossy stone gateway with a dark passage; draw.js adds the exit glow. */
export function gate(p, x0, y0, map, c, r) {
  const top = map.at(c, r - 1) !== 'D';
  for (let y = 0; y < S; y++) for (let x = 2; x < S - 2; x++) {
    if (top && (x - 7.5) ** 2 + (16 - y) ** 2 * 0.55 > 40) continue;
    p.set(x0 + x, y0 + y, mix('#03060a', '#0f3a3c', y / 16 * (top ? 0.4 : 1)));
  }
  for (const px of [0, S - 2]) for (let y = 0; y < S; y++) { p.set(x0 + px, y0 + y, (y0 + y) % 6 === 5 ? MORTAR : ROCK); p.set(x0 + px + 1, y0 + y, (y0 + y) % 6 === 5 ? MORTAR : ROCK_LO); }
  if (top) {
    p.rect(x0 - 3, y0 - 4, S + 6, 4, ROCK); p.hline(x0 - 3, y0 - 4, S + 6, ROCK_HI); p.hline(x0 - 3, y0 - 1, S + 6, ROCK_LO); // lintel
    for (let x = -3; x < S + 3; x++) if (hash2(x0 + x, y0, 5) < 0.45) p.set(x0 + x, y0 - 5, MOSS);
  }
}

/** Near bamboo: canes rising from terrace tops through the open grove, painted only into still-empty pixels (behind everything). */
function canes(p, map) {
  for (let c = 1; c < map.W - 1; c++) for (let k = 0; k < 2; k++) {
    if (hash2(c, k, 61) > 0.32) continue;
    let r = 1; while (r < map.H && !(map.solid(c, r) && !map.solid(c, r - 1))) r++;
    if (r >= map.H) continue;
    const x = c * S + 2 + Math.floor(hash2(c, k, 62) * 11), base = r * S, w = hash2(c, k, 63) < 0.4 ? 3 : 4, seg = 18 + Math.floor(hash2(c, k, 64) * 10);
    const dark = 0.25 + hash2(c, k, 65) * 0.3;
    for (let y = base - 1; y >= 0; y--) for (let i = 0; i < w; i++) {
      if (p.has(x + i, y)) continue;
      const nodeRow = (base - y) % seg === 0;
      p.set(x + i, y, tone(nodeRow ? NODE : i === 0 ? CANE_HI : i === w - 1 ? CANE_LO : CANE, -dark));
    }
    for (let y = base - seg * 2; y > 0; y -= seg) if (hash2(x, y, 66) < 0.6) leaves(p, x + (hash2(x, y, 67) < 0.5 ? -1 : w), y, hash2(x, y, 67) < 0.5 ? -1 : 1, dark);
  }
}
function leaves(p, x, y, dir, dark) {
  for (let j = 0; j < 3; j++) {
    const len = 6 + j * 2, dy = j * 2 - 2;
    for (let i = 0; i < len; i++) { const px = x + dir * i, py = y + dy + Math.round(i * 0.35); if (!p.has(px, py)) p.set(px, py, tone(i < len / 2 ? LEAF_HI : LEAF, -dark)); }
  }
}

/** Paint the static bamboo layer. {sky: false} leaves the open grove transparent (the renderer scrolls a parallax sky behind it);
 *  the default bakes a sky under it so the whole buffer is opaque (Node tests, screenshots of the raw layer). */
export function paintBamboo(map, { sky = true } = {}) {
  const p = new PixBuf(map.W * S, map.H * S);
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) {
    const ch = map.at(c, r), x0 = c * S, y0 = r * S;
    if (ch === '#') terrace(p, x0, y0, map, c, r, false);
    else if (ch === 'S') terrace(p, x0, y0, map, c, r, true);
    else if (ch === '.') ruin(p, x0, y0, map, c, r);
    else if (ch === '=') walkway(p, x0, y0, map, c, r);
    else if (ch === 'R') roof(p, x0, y0, map, c, r);
    else if (ch === 'I') torii(p, x0, y0, map, c, r);
    else if (ch === 'T') lantern(p, x0, y0, map, c, r);
    else if (ch === '^') stakes(p, x0, y0);
    else if (ch === 'D') gate(p, x0, y0, map, c, r);
  }
  nuki(p, map);
  for (let r = 1; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.at(c, r) === '=' && map.at(c, r - 1) === ' ') railing(p, c * S, (r - 1) * S, map.at(c - 1, r) !== '=', map.at(c + 1, r) !== '=', c);
  canes(p, map);
  if (sky) { // bake: open-grove pixels get the night sky
    const bg = paintSky(p.w, p.h);
    for (let i = 3; i < p.rgba.length; i += 4) if (p.rgba[i] < 255) { p.rgba[i - 3] = bg.rgba[i - 3]; p.rgba[i - 2] = bg.rgba[i - 2]; p.rgba[i - 1] = bg.rgba[i - 1]; p.rgba[i] = 255; }
  }
  return p;
}

/** Lantern glow points in tiles (the light pass glows from these): the toro's fire box, or the hanging lantern's paper. */
export function lanterns(map) {
  const out = [];
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.at(c, r) === 'T') out.push(map.solid(c, r + 1) ? { x: c + 0.5, y: r + 0.45 } : { x: c + 0.56, y: r + 0.5 });
  return out;
}

/** Night grove backdrop of w x h art px: teal-navy gradient, a few stars, three depths of bamboo silhouettes and ground mist. Deterministic. */
export function paintSky(w, h) {
  const p = new PixBuf(w, h), hor = Math.round(h * 0.8);
  for (let y = 0; y < h; y++) {
    const t = y / hor, k = t < 0.5 ? mix(SKY_TOP, SKY_MID, t / 0.5) : mix(SKY_MID, SKY_LOW, Math.min(1, (t - 0.5) / 0.5));
    for (let x = 0; x < w; x++) p.set(x, y, k);
  }
  for (let y = 0; y < hor * 0.5; y++) for (let x = 0; x < w; x++) { const v = hash2(x, y, 98); if (v < 0.0018) p.set(x, y, v < 0.0005 ? '#ffffff' : '#9fc0c8'); }
  const grove = (seed, spacing, wMin, col, nodeCol, mistTo) => {   // one depth of canes, full height, with node rings and a few leaf sprays
    for (let x0 = -4; x0 < w; x0 += spacing) {
      if (hash2(x0, seed, 1) < 0.25) continue;
      const x = x0 + Math.floor(hash2(x0, seed, 2) * spacing * 0.7), cw = wMin + Math.floor(hash2(x0, seed, 3) * 2), seg = 20 + Math.floor(hash2(x0, seed, 4) * 14);
      for (let y = 0; y < h; y++) {
        const fog = Math.max(0, (y - hor * 0.55) / (h - hor * 0.55)) * mistTo;
        for (let i = 0; i < cw; i++) p.set(x + i, y, mix(y % seg === 0 ? nodeCol : col, SKY_LOW, fog));
      }
      for (let y = seg; y < hor * 0.7; y += seg) if (hash2(x, y, 5) < 0.45) {
        const dir = hash2(x, y, 6) < 0.5 ? -1 : 1;
        for (let j = 0; j < 3; j++) for (let i = 0; i < 7 + j * 2; i++) p.set(x + (dir < 0 ? -1 : cw) + dir * i, y + j * 2 - 2 + Math.round(i * 0.35), col);
      }
    }
  };
  grove(11, 26, 2, '#13303a', '#1d4048', 0.7);
  grove(12, 34, 3, '#0c2129', '#173540', 0.5);
  for (let y = hor - 12; y < h; y++) for (let x = 0; x < w; x++) if (hash2(x >> 4, y >> 1, 3) < 0.4 + (y - hor) / 60) p.set(x, y, mix(toHex(p.get(x, y)), '#5d8288', 0.22)); // mist bank
  grove(13, 44, 4, '#071419', '#10262c', 0.25);
  return p;
}
function toHex(k) { return '#' + [k.r, k.g, k.b].map((v) => v.toString(16).padStart(2, '0')).join(''); }
