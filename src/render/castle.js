// Procedural Japanese Castle (night) art, Level 2-1: ishigaki ramparts, plaster walls, a red wooden bridge, kawara roofs, torii and
// paper lanterns, painted once into a PixBuf at 16 px per tile. Node-safe (test/render/castle.test.mjs). The tile legend is the shared
// one (src/levels/level.js); this file only decides how each char LOOKS in the 'castle-night' biome. Open sky (' ') is transparent in
// the front layer; paintSky() is the parallax backdrop draw.js scrolls slower than the level (keep, mountains, moon, stars).
import { PixBuf, hash2, shade, mix } from '../kits/art-kit/index.js';
import { TILE_PX as S } from '../core/defs.js';

const tone = (c, d) => shade(c, 1 + d);
const ROCK = '#5f6a88', ROCK_HI = '#a4b0cf', ROCK_LO = '#39425c', MORTAR = '#171c30', EDGE = '#080b18', MOSS = '#4d7e4c', MOSS_LO = '#35603b';
const WALL = '#3f496e', WALL_BEAM = '#1d1a2c', WALL_LO = '#222845';
const WOOD = '#92482f', WOOD_HI = '#c46a4a', WOOD_LO = '#4d2224', RAIL = '#b8452f', RAIL_LO = '#6b2225';
const ROOF = '#2d3a60', ROOF_HI = '#6a80b4', ROOF_LO = '#131a32', ROOF_EDGE = '#0a0e1e';
const TORII = '#cf4632', TORII_LO = '#7d2222', TORII_BLACK = '#14101c';
const PAPER = '#ff9c3e', PAPER_HI = '#ffe4a0', PAPER_LO = '#c4561e';
const IRON = '#2c3140', IRON_HI = '#6a7590', PIT = '#080c1c';

const SKY_TOP = '#050920', SKY_MID = '#141f4c', SKY_LOW = '#34447e';

/** Is there castle wall (the '.' backdrop) beside or below this tile, so props there sit on plaster rather than open sky? */
const onWall = (map, c, r) => map.at(c - 1, r) === '.' || map.at(c + 1, r) === '.' || map.at(c, r + 1) === '.';

/** Plaster wall with timber framing, in world pixel space so the pattern runs on across tiles. */
function wall(p, x0, y0, map, c, r) {
  const sky = (dc, dr) => map.at(c + dc, r + dr) === ' ';
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const wx = x0 + x, wy = y0 + y, panel = Math.floor(wx / 32) + Math.floor(wy / 48) * 7;
    let k = tone(WALL, (hash2(panel, 1, 5) - 0.5) * 0.12);
    if (hash2(wx, wy, 8) < 0.04) k = tone(k, -0.12);
    if (wx % 32 < 2 || wx % 32 === 2 && false) k = WALL_BEAM;                              // vertical timber post
    else if (wy % 48 < 2) k = WALL_BEAM;                                                    // horizontal rail
    else if (wx % 32 === 2 || wy % 48 === 2) k = tone(k, -0.18);                            // beam shadow
    if (!sky(0, 1) && map.at(c, r + 1) !== '.' && y >= 9) k = (wx + wy) % 6 < 1 || (wx - wy) % 6 === 0 ? WALL_BEAM : tone(WALL_LO, (hash2(wx, wy, 2) - 0.5) * 0.1); // namako lattice base
    p.set(wx, wy, k);
  }
  if (sky(0, -1)) {                                                                         // tiled cap along a wall top that meets the sky
    for (let x = 0; x < S; x++) {
      p.set(x0 + x, y0, ROOF_EDGE); p.set(x0 + x, y0 + 1, ROOF_HI);
      for (let y = 2; y < 5; y++) p.set(x0 + x, y0 + y, (x0 + x + (y % 2) * 4) % 8 === 7 ? ROOF_LO : ROOF);
      p.set(x0 + x, y0 + 5, ROOF_EDGE);
    }
  }
}

/** Depth of the rock below the surface: deep ishigaki is darker so the walkable top reads. */
function depth(map, c, r) {
  for (let d = 1; d <= 3; d++) for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) if (!map.solid(c + dc, r + dr)) return d - 1;
  return 3;
}

/** Ishigaki: irregular dry-stone blocks in courses, a moonlit top edge, moss in the joints. */
function rampart(p, x0, y0, map, c, r, steps) {
  const open = (dc, dr) => !map.solid(c + dc, r + dr);
  const tint = -depth(map, c, r) * 0.12 + (steps ? 0.05 : 0);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const wx = x0 + x, wy = y0 + y, course = Math.floor(wy / 8), bx = wx + Math.floor(hash2(course, 7, 1) * 22), blk = Math.floor(bx / 14);
    const jit = Math.floor(hash2(blk, course, 5) * 5) - 2, mortar = wy % 8 === 7 || (bx + jit) % 14 === 13;
    let k = mortar ? MORTAR : tone(ROCK, (hash2(blk, course, 7) - 0.5) * 0.28 + tint);
    if (!mortar) {
      if (wy % 8 === 0 || (bx + jit) % 14 === 0) k = tone(k, 0.13);
      else if (wy % 8 === 6 || (bx + jit) % 14 === 12) k = tone(k, -0.18);
      if (hash2(wx, wy, 11) < 0.04) k = ROCK_LO;
      if (wy % 8 >= 5 && hash2(wx, wy, 13) < 0.06) k = MOSS_LO;                            // damp moss in the lower joints
    }
    if (open(0, -1) && y < 2) k = y === 0 ? EDGE : ROCK_HI;                                 // moonlit walkable top
    if (open(0, -1) && y === 2 && hash2(wx, 0, 21) < 0.4) k = MOSS;
    if (steps && !mortar && y % 8 === 0) k = ROCK_HI;                                       // stair tread
    if (open(-1, 0) && x === 0) k = EDGE;
    if (open(1, 0) && x === S - 1) k = EDGE;
    if (open(0, 1) && y === S - 1) k = EDGE;
    p.set(wx, wy, k);
  }
  if (open(0, -1)) for (let x = 0; x < S; x++) if (hash2(x0 + x, y0, 33) < 0.2) p.set(x0 + x, y0 - 1, MOSS);
}

/** Bridge deck: red-brown planks; the railing is added in a later pass (it stands in the tile above). */
function deck(p, x0, y0, map, c, r) {
  const wl = map.at(c - 1, r) !== '=', wr = map.at(c + 1, r) !== '=';
  for (let x = 0; x < S; x++) {
    const seam = (x0 + x) % 5 === 4, end = (wl && x === 0) || (wr && x === S - 1);
    p.set(x0 + x, y0, EDGE);
    p.set(x0 + x, y0 + 1, seam ? WOOD : WOOD_HI);
    p.set(x0 + x, y0 + 2, seam ? WOOD_LO : tone(WOOD, (hash2(x0 + x, y0, 4) - 0.5) * 0.18));
    p.set(x0 + x, y0 + 3, tone(WOOD, -0.25));
    for (let y = 4; y < 7; y++) p.set(x0 + x, y0 + y, end ? EDGE : y === 4 ? WOOD_LO : tone(WOOD_LO, -0.15));
    p.set(x0 + x, y0 + 7, EDGE);
  }
  if (map.at(c, r + 1) === ' ' || map.at(c, r + 1) === '.') {                                // arched brace under the deck
    const mid = c % 2 === 0;
    for (let i = 0; i < 6; i++) { p.set(x0 + (mid ? 3 + i : 12 - i), y0 + 8 + i, WOOD_LO); p.set(x0 + (mid ? 4 + i : 11 - i), y0 + 8 + i, tone(WOOD, -0.35)); }
  }
}
function railing(p, x0, y0) { // drawn in the open tile above a deck tile, starting at its top-left
  for (const px of [1, 13]) { p.rect(x0 + px, y0 + 5, 2, 11, RAIL); p.vline(x0 + px, y0 + 5, 11, WOOD_HI); p.rect(x0 + px - 1, y0 + 4, 4, 2, RAIL_LO); }
  p.rect(x0, y0 + 6, S, 2, RAIL); p.hline(x0, y0 + 6, S, WOOD_HI); p.hline(x0, y0 + 8, S, RAIL_LO);
  p.rect(x0, y0 + 11, S, 1, RAIL_LO);
}

/** Kawara roof: courses of curved tiles with lit ridge edge, antefix round ends along the eave, upswept ends. */
function roof(p, x0, y0, map, c, r) {
  if (onWall(map, c, r)) wall(p, x0, y0, map, c, r);
  const wl = map.at(c - 1, r) !== 'R', wr = map.at(c + 1, r) !== 'R';
  for (let x = 0; x < S; x++) {
    const wx = x0 + x;
    p.set(wx, y0, ROOF_HI);
    for (let y = 1; y < 9; y++) {
      const course = Math.floor((y - 1) / 3), off = (course % 2) * 4, edge = (wx + off) % 8 === 7, last = (y - 1) % 3 === 2;
      let k = tone(ROOF, (hash2(Math.floor((wx + off) / 8), course + r * 3, 6) - 0.5) * 0.2);
      if (edge) k = ROOF_LO; else if (last) k = tone(k, -0.25); else if ((y - 1) % 3 === 0) k = tone(k, 0.14);
      p.set(wx, y0 + y, k);
    }
    p.set(wx, y0 + 9, ROOF_EDGE);
    const lip = x % 8;                                                                        // round antefix ends hang below the eave
    if (lip >= 1 && lip <= 6) { p.set(wx, y0 + 10, ROOF_HI); if (lip >= 2 && lip <= 5) p.set(wx, y0 + 11, ROOF_LO); }
    else p.set(wx, y0 + 10, ROOF_EDGE);
  }
  if (wl) { p.vline(x0, y0 + 1, 10, ROOF_EDGE); p.hline(x0, y0 - 1, 3, ROOF_EDGE); p.set(x0, y0 - 2, ROOF_EDGE); p.hline(x0 + 1, y0 - 1, 2, ROOF_HI); } // upswept tip
  if (wr) { p.vline(x0 + S - 1, y0 + 1, 10, ROOF_EDGE); p.hline(x0 + S - 3, y0 - 1, 3, ROOF_EDGE); p.set(x0 + S - 1, y0 - 2, ROOF_EDGE); p.hline(x0 + S - 3, y0 - 1, 2, ROOF_HI); }
}

/** Torii: a row of I is the kasagi/shimaki beam, a lone I the pillar (nuki crossbars are drawn in torii()). */
function toriiTile(p, x0, y0, map, c, r) {
  if (onWall(map, c, r)) wall(p, x0, y0, map, c, r);
  const isI = (dc, dr) => map.at(c + dc, r + dr) === 'I', beam = isI(-1, 0) || isI(1, 0), cap = !isI(0, -1);
  if (beam) {
    const wl = !isI(-1, 0), wr = !isI(1, 0);
    p.rect(x0 - (wl ? 2 : 0), y0 + 2, S + (wl ? 2 : 0) + (wr ? 2 : 0), 3, TORII_BLACK);   // kasagi, overhanging at the ends
    p.hline(x0 - (wl ? 2 : 0), y0 + 1, S + (wl ? 2 : 0) + (wr ? 2 : 0), '#2c2438');
    p.rect(x0, y0 + 5, S, 4, TORII); p.hline(x0, y0 + 5, S, '#ee7a5a'); p.hline(x0, y0 + 8, S, TORII_LO);
    p.vline(x0 + (wl ? 4 : 0), y0 + 5, 11, TORII); // tie in the pillar below
    if (wl) p.rect(x0 + 4, y0 + 9, 7, 7, TORII); else if (wr) p.rect(x0 + 5, y0 + 9, 7, 7, TORII);
  } else {
    p.rect(x0 + 4, y0, 7, S, TORII); p.vline(x0 + 5, y0, S, '#ee7a5a'); p.vline(x0 + 9, y0, S, TORII_LO); p.vline(x0 + 10, y0, S, TORII_LO);
    if (!isI(0, 1)) { p.rect(x0 + 3, y0 + 11, 9, 5, TORII_BLACK); p.hline(x0 + 3, y0 + 11, 9, '#2c2438'); }   // black base
  }
}
function nuki(p, map) { // crossbars between the pillars one row under a beam run
  for (let r = 0; r < map.H - 1; r++) for (let c = 0; c < map.W; c++) {
    if (map.at(c, r) !== 'I' || map.at(c - 1, r) === 'I' || map.at(c + 1, r) !== 'I') continue;
    let e = c; while (map.at(e + 1, r) === 'I') e++;
    const y = (r + 1) * S + 2;
    p.rect(c * S + 8, y, (e - c) * S + 1, 3, TORII); p.hline(c * S + 8, y, (e - c) * S + 1, '#ee7a5a'); p.hline(c * S + 8, y + 3, (e - c) * S + 1, TORII_LO);
  }
}

/** Chochin: a paper lantern on a short bracket; draw.js adds the warm glow. */
function lantern(p, x0, y0, map, c, r) {
  if (map.at(c - 1, r) === '.' && map.at(c + 1, r) === '.') wall(p, x0, y0, map, c, r);
  p.rect(x0 + 5, y0, 9, 2, WOOD_LO); p.vline(x0 + 8, y0 + 2, 2, '#9a9ab0');
  p.rect(x0 + 6, y0 + 4, 5, 1, TORII_BLACK);
  for (let y = 5; y < 14; y++) {
    const k = (y - 9.5) / 4.8, half = Math.round(4.6 * Math.sqrt(Math.max(0, 1 - k * k)));
    for (let x = -half; x <= half; x++) p.set(x0 + 8 + x, y0 + y, Math.abs(x) >= half - 0 && half > 1 ? PAPER_LO : x < -1 ? PAPER : PAPER_HI);
    if (y % 3 === 2) for (let x = -half; x <= half; x++) p.set(x0 + 8 + x, y0 + y, PAPER_LO);   // ribs
  }
  p.rect(x0 + 6, y0 + 14, 5, 1, TORII_BLACK); p.vline(x0 + 8, y0 + 15, 1, PAPER_LO);
}

/** Moat: dark water and spikes; the pit stays readable against the pale stone around it. */
function spikes(p, x0, y0) {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) p.set(x0 + x, y0 + y, mix(PIT, '#16264e', y / S * 0.7 + (hash2(x0 + x, y0 + y, 3) < 0.05 ? 0.25 : 0)));
  for (let i = 0; i < 4; i++) {
    const cx = x0 + 2 + i * 4;
    for (let h = 0; h < 9; h++) {
      const half = Math.floor((9 - h) / 4);
      for (let dx = -half; dx <= half; dx++) p.set(cx + dx, y0 + S - 1 - h, dx < 0 ? IRON_HI : dx > 0 ? EDGE : '#aab6cc');
    }
  }
}

/** Castle gate: lacquered posts, a dark doorway with studded leaves ajar and the exit light behind them. */
function gate(p, x0, y0, map, c, r) {
  wall(p, x0, y0, map, c, r);
  const top = map.at(c, r - 1) !== 'D';
  for (let y = 0; y < S; y++) for (let x = 1; x < S - 1; x++) {
    if (top && (x - 7.5) ** 2 + (16 - y) ** 2 * 0.6 > 64) continue;
    p.set(x0 + x, y0 + y, mix('#05070c', '#10353f', y / 16 * (top ? 0.4 : 1)));
  }
  p.vline(x0, y0, S, TORII); p.vline(x0 + S - 1, y0, S, TORII); p.vline(x0 + 1, y0, S, TORII_LO); p.vline(x0 + S - 2, y0, S, TORII_LO);
  if (top) {
    p.rect(x0, y0, S, 3, TORII_BLACK); p.hline(x0, y0 + 3, S, TORII); for (let x = 3; x < S - 3; x += 3) p.vline(x0 + x, y0 + 5, 3, IRON_HI);
    for (let y = -6; y < 0; y++) for (let x = -6; x < S + 6; x++) p.set(x0 + x, y0 + y, y === -6 ? ROOF_HI : y === -1 ? ROOF_EDGE : (x + 6 + (y % 2) * 4) % 8 === 7 ? ROOF_LO : ROOF); // small kawara hood over the doorway
    p.hline(x0 - 7, y0 - 7, 2, ROOF_EDGE); p.hline(x0 + S + 5, y0 - 7, 2, ROOF_EDGE);
  }
}

/** Paint the static castle layer. {sky: false} leaves open sky transparent (the renderer scrolls a parallax sky behind it);
 *  the default bakes a sky under it so the whole buffer is opaque (Node tests, screenshots of the raw layer). */
export function paintCastle(map, { sky = true } = {}) {
  const p = new PixBuf(map.W * S, map.H * S);
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) {
    const ch = map.at(c, r), x0 = c * S, y0 = r * S;
    if (ch === '#') rampart(p, x0, y0, map, c, r, false);
    else if (ch === 'S') rampart(p, x0, y0, map, c, r, true);
    else if (ch === '.') wall(p, x0, y0, map, c, r);
    else if (ch === '=') { if (onWall(map, c, r)) wall(p, x0, y0, map, c, r); deck(p, x0, y0, map, c, r); }
    else if (ch === 'R') roof(p, x0, y0, map, c, r);
    else if (ch === 'I') toriiTile(p, x0, y0, map, c, r);
    else if (ch === 'T') lantern(p, x0, y0, map, c, r);
    else if (ch === '^') spikes(p, x0, y0);
    else if (ch === 'D') gate(p, x0, y0, map, c, r);
  }
  nuki(p, map);
  for (let r = 1; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.at(c, r) === '=' && map.at(c, r - 1) !== '#') railing(p, c * S, (r - 1) * S);
  for (let r = 1; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.solid(c, r) && !map.solid(c, r - 1)) for (let x = 0; x < S; x++) if (hash2(c * S + x, r * S, 33) < 0.2) p.set(c * S + x, r * S - 1, MOSS);
  if (sky) { // bake: open-sky pixels get the night sky
    const bg = paintSky(p.w, p.h);
    for (let i = 3; i < p.rgba.length; i += 4) if (p.rgba[i] < 255) { p.rgba[i - 3] = bg.rgba[i - 3]; p.rgba[i - 2] = bg.rgba[i - 2]; p.rgba[i - 1] = bg.rgba[i - 1]; p.rgba[i] = 255; }
  }
  return p;
}

/** Lantern anchor points in tiles (the light pass glows from these). */
export function lanterns(map) {
  const out = [];
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.at(c, r) === 'T') out.push({ x: c + 0.5, y: r + 0.6 });
  return out;
}

function tier(p, cx, base, w, h, roofW) { // one keep storey: plaster box, lit windows, upswept kawara roof
  p.rect(cx - w / 2, base - h, w, h, '#1b2552'); p.vline(cx - w / 2, base - h, h, '#2e3d7c');
  for (let x = cx - w / 2 + 5; x < cx + w / 2 - 4; x += 9) if (hash2(x, base, 4) < 0.7) p.rect(x, base - h + 4, 3, 4, '#f2b04a');
  const ry = base - h;
  p.poly([[cx - roofW / 2 - 4, ry - 6], [cx - roofW / 2 + 4, ry + 2], [cx + roofW / 2 - 4, ry + 2], [cx + roofW / 2 + 4, ry - 6], [cx + roofW / 2, ry - 1], [cx + roofW / 2 - 8, ry - 7], [cx - roofW / 2 + 8, ry - 7], [cx - roofW / 2, ry - 1]], '#0b1030');
  p.hline(cx - roofW / 2 + 6, ry - 7, roofW - 12, '#2a3a78');
}

/** The moon (48 px square, transparent corners). draw.js pins it to the screen, so it never slides under the HUD. */
export function paintMoon() {
  const p = new PixBuf(48, 48), m = 24;
  p.circle(m, m, 22, '#2a3a78'); p.circle(m, m, 16, '#6a7cb4'); p.circle(m, m, 12, '#f4f1dc');
  p.circle(m - 3, m - 2, 2, '#dcd8bc'); p.circle(m + 4, m + 3, 2, '#e4e0c8'); p.circle(m + 1, m - 5, 1, '#dcd8bc');
  return p;
}

/** Night backdrop of w x h art px: gradient, stars, two mountain ridges, the keep (tenshu) and mist. Deterministic. */
export function paintSky(w, h) {
  const p = new PixBuf(w, h), hor = Math.round(h * 0.78);
  for (let y = 0; y < h; y++) {
    const t = y / hor, k = t < 0.55 ? mix(SKY_TOP, SKY_MID, t / 0.55) : mix(SKY_MID, SKY_LOW, Math.min(1, (t - 0.55) / 0.45));
    for (let x = 0; x < w; x++) p.set(x, y, k);
  }
  for (let y = 0; y < hor * 0.8; y++) for (let x = 0; x < w; x++) {
    const v = hash2(x, y, 99);
    if (v < 0.0035) p.set(x, y, v < 0.0009 ? '#ffffff' : '#9fb0e0');
  }
  const ridge = (base, amp, step, seed, col, hi) => {
    for (let x = 0; x < w; x++) {
      const a = Math.floor(x / step), f = (x % step) / step, h0 = hash2(a, seed, 1), h1 = hash2(a + 1, seed, 1);
      const y = Math.round(base - (h0 + (h1 - h0) * (f * f * (3 - 2 * f))) * amp);
      for (let yy = y; yy < h; yy++) p.set(x, yy, yy === y && hi ? hi : col);
    }
  };
  ridge(hor - 10, 46, 70, 3, '#14204a', '#233472');
  const kx = Math.round(w * 0.6), kb = hor - 14;                                             // the keep sits on a stone base on the near ridge
  p.poly([[kx - 52, kb + 14], [kx - 38, kb - 8], [kx + 38, kb - 8], [kx + 52, kb + 14]], '#0e1538');
  tier(p, kx, kb - 8, 62, 14, 76); tier(p, kx, kb - 22, 48, 13, 62); tier(p, kx, kb - 35, 36, 12, 48); tier(p, kx, kb - 47, 24, 10, 36);
  p.rect(kx - 1, kb - 66, 2, 12, '#0b1030'); p.poly([[kx - 5, kb - 58], [kx, kb - 66], [kx + 5, kb - 58]], '#0b1030'); // shachihoko ridge ornament
  ridge(hor + 6, 34, 46, 9, '#0c1334', '#18265a');
  for (let y = hor - 8; y < h; y++) for (let x = 0; x < w; x++) if (y > hor && hash2(x >> 3, y, 2) < 0.5) p.set(x, y, mix('#0c1334', '#34447e', 0.18)); // mist
  for (let y = hor + 20; y < h; y++) for (let x = 0; x < w; x++) p.set(x, y, '#080c20');
  return p;
}
