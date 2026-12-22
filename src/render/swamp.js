// Procedural Misty Ancient Swamp (night) art, Level 4-1: sunken mossy ruins (the bamboo painters, src/render/bamboo.js), dark
// reflective water with lily pads, boardwalks on pilings, iron braziers, twisted willows and cattails. Painted once into a PixBuf at
// 16 px per tile. Node-safe (test/render/swamp.test.mjs). The tile legend is the shared one (src/levels/level.js); this file only
// decides how each char LOOKS in the 'swamp-night' biome. Open swamp (' ') is transparent in the front layer except for the near
// willows and reeds; paintSky() is the parallax backdrop draw.js scrolls slower than the level.
import { PixBuf, hash2, shade, mix } from '../kits/art-kit/index.js';
import { TILE_PX as S } from '../core/defs.js';
import { paintMoon } from './castle.js';
import { terrace, ruin, walkway, railing, roof, torii, nuki, lantern, gate } from './bamboo.js';

export { paintMoon };

const tone = (c, d) => shade(c, 1 + d);
const WATER = '#0d2a33', WATER_HI = '#3f7680', WATER_LO = '#06141a', SHEEN = '#9fd0d0', MOON_GLINT = '#e8ecd0';
const PAD = '#3f7a3a', PAD_HI = '#7cb85a', PAD_LO = '#24482a', BLOOM = '#e8b8c8';
const IRON = '#2a2a30', IRON_HI = '#5c5e6a', EMBER = '#ff8a2a';
const PILE = '#5a3e2a', PILE_HI = '#86603e', PILE_LO = '#2e2018';
const BARK = '#3b2e26', BARK_HI = '#5e4a3a', BARK_LO = '#1e1713', WILLOW = '#4f7a3a', WILLOW_HI = '#86b058', WILLOW_LO = '#2c4a26';
const REED = '#55743a', REED_HI = '#8aa85a', CATTAIL = '#5a3a22';

const SKY_TOP = '#060b18', SKY_MID = '#14243a', SKY_LOW = '#3a5462';

/** Swamp water: the top row has a lit surface line, ripples, lily pads and a moon glint; rows below are darker depth. */
function water(p, x0, y0, map, c, r) {
  const surface = map.at(c, r - 1) !== '^';
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const wx = x0 + x, wy = y0 + y, d = surface ? y / S : 1;
    let k = mix(WATER, WATER_LO, Math.min(1, d * 0.8 + (surface ? 0 : 0.2)));
    if (surface && y > 2 && (wy * 3 + Math.floor(wx / 7) * 5) % 11 === 0 && hash2(wx >> 2, wy, 3) < 0.55) k = WATER_HI;   // ripple streaks
    if (!surface && hash2(wx, wy, 5) < 0.02) k = tone(WATER, 0.15);                                                         // murk
    p.set(wx, wy, k);
  }
  if (!surface) return;
  for (let x = 0; x < S; x++) { p.set(x0 + x, y0, SHEEN); p.set(x0 + x, y0 + 1, mix(SHEEN, WATER, 0.6)); }
  if (hash2(c, r, 7) < 0.55) {                                                                                               // a lily pad (sometimes in bloom)
    const cx = x0 + 3 + Math.floor(hash2(c, r, 8) * 9), cy = y0 + 4;
    p.ellipse(cx, cy, 4, 1.6, PAD); p.hline(cx - 3, cy - 1, 6, PAD_HI); p.set(cx + 2, cy, PAD_LO); p.set(cx + 3, cy, WATER);
    if (hash2(c, r, 9) < 0.3) { p.set(cx - 1, cy - 2, BLOOM); p.set(cx, cy - 2, '#fff0f4'); p.set(cx, cy - 3, BLOOM); }
  }
  if (hash2(c, r, 10) < 0.3) p.hline(x0 + 2 + Math.floor(hash2(c, r, 11) * 8), y0 + 2, 4, MOON_GLINT);
}

/** Iron brazier on stone: a tripod and a basket; draw.js adds the live flame and glow. On open air: a hanging lantern (bamboo's). */
function brazier(p, x0, y0, map, c, r) {
  if (!map.solid(c, r + 1)) return lantern(p, x0, y0, map, c, r);
  p.line(x0 + 4, y0 + 15, x0 + 7, y0 + 8, IRON); p.line(x0 + 12, y0 + 15, x0 + 9, y0 + 8, IRON); p.vline(x0 + 8, y0 + 8, 8, IRON_HI);
  p.rect(x0 + 4, y0 + 4, 9, 4, IRON); p.hline(x0 + 4, y0 + 4, 9, IRON_HI);
  for (let x = 5; x < 12; x += 2) p.vline(x0 + x, y0 + 5, 2, EMBER);
  p.hline(x0 + 5, y0 + 3, 7, '#ffd080');
}

/** Pilings: posts from boardwalk ends (and every third tile) down into the water, painted only into still-empty pixels. */
function pilings(p, map) {
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) {
    if (map.at(c, r) !== '=' || map.at(c, r + 1) !== ' ') continue;
    const end = map.at(c - 1, r) !== '=' || map.at(c + 1, r) !== '=';
    if (!end && c % 3) continue;
    const px = c * S + (map.at(c - 1, r) !== '=' ? 2 : map.at(c + 1, r) !== '=' ? S - 5 : 7);
    let e = r + 1; while (e < map.H && map.at(c, e) === ' ') e++;
    for (let y = (r + 1) * S - 11; y < e * S + 4; y++) for (let i = 0; i < 3; i++) if (!p.has(px + i, y)) p.set(px + i, y, i === 0 ? PILE_HI : i === 2 ? PILE_LO : PILE);
    if (map.at(c, e) === '^') for (let i = -1; i < 4; i++) p.set(px + i, e * S + 1, SHEEN);                            // ring where it meets the water
  }
}

/** Reeds and cattails along the banks (stone beside water), and twisted willows on a few terraces; behind everything else. */
function flora(p, map) {
  for (let r = 1; r < map.H; r++) for (let c = 1; c < map.W - 1; c++) {
    if (!(map.solid(c, r) && map.at(c, r - 1) === ' ')) continue;                             // open air above: never the bed under the water
    const bank = map.at(c - 1, r + 1) === '^' || map.at(c + 1, r + 1) === '^' || map.at(c - 1, r) === ' ' && map.at(c - 1, r + 2) === '^' || map.at(c + 1, r) === ' ' && map.at(c + 1, r + 2) === '^';
    if (bank) for (let i = 0; i < 5; i++) {
      const x = c * S + 1 + Math.floor(hash2(c, i, 21) * 14), h = 8 + Math.floor(hash2(c, i, 22) * 12), lean = hash2(c, i, 23) < 0.5 ? -1 : 1;
      for (let y = 0; y < h; y++) { const px = x + (y > h * 0.6 ? lean : 0), py = r * S - 1 - y; if (!p.has(px, py)) p.set(px, py, y > h - 3 ? REED_HI : REED); }
      if (i % 2 === 0) { const px = x, py = r * S - h - 1; for (let y = 0; y < 4; y++) if (!p.has(px, py + y)) { p.set(px, py + y, CATTAIL); p.set(px + 1, py + y, tone(CATTAIL, -0.3)); } }
    }
    if (hash2(c, r, 31) < 0.06 && map.solid(c - 1, r) && map.solid(c + 1, r)) willow(p, c * S + 8, r * S, Math.floor(hash2(c, r, 32) * 1000));
  }
}
function willow(p, bx, by, seed) {
  const h = 52 + (seed % 30), lean = seed % 2 ? 1 : -1;
  for (let y = 0; y < h; y++) {                                                                // a twisted trunk, wider at the root
    const t = y / h, cx = bx + Math.round(Math.sin(t * 3.1 + seed) * 4 * t) + Math.round(lean * t * t * 10), w = Math.max(3, Math.round(7 - t * 4));
    for (let i = 0; i < w; i++) if (!p.has(cx - (w >> 1) + i, by - 1 - y)) p.set(cx - (w >> 1) + i, by - 1 - y, i === 0 ? BARK_HI : i === w - 1 ? BARK_LO : BARK);
  }
  for (const dx of [-5, -3, 3, 5]) for (let i = 0; i < 5; i++) if (!p.has(bx + dx + Math.sign(dx) * i, by - 1 - (i >> 1))) p.set(bx + dx + Math.sign(dx) * i, by - 1 - (i >> 1), BARK_LO); // roots
  const top = by - h, cx = bx + lean * 10;
  for (let j = 0; j < 34; j++) {                                                               // drooping fronds hanging from the crown
    const fx = cx - 30 + Math.floor(hash2(seed, j, 1) * 60), fy = top - 6 + Math.floor(hash2(seed, j, 2) * 14), len = 12 + Math.floor(hash2(seed, j, 3) * 26);
    for (let y = 0; y < len; y++) { const px = fx + Math.round(Math.sin(y / 6 + j) * 1), py = fy + y; if (!p.has(px, py)) p.set(px, py, y < 3 ? WILLOW_HI : (y + j) % 5 === 0 ? WILLOW_HI : y > len - 4 ? WILLOW_LO : WILLOW); }
  }
  for (let j = 0; j < 90; j++) { const a = hash2(seed, j, 4) * Math.PI, rr = 10 + hash2(seed, j, 5) * 24, px = Math.round(cx + Math.cos(a) * rr * 1.2), py = Math.round(top + 2 - Math.sin(a) * rr * 0.5); if (!p.has(px, py)) p.set(px, py, hash2(seed, j, 6) < 0.4 ? WILLOW_HI : WILLOW); }
}

/** Paint the static swamp layer. {sky: false} leaves open swamp transparent (the renderer scrolls a parallax sky behind it);
 *  the default bakes a sky under it so the whole buffer is opaque (Node tests, screenshots of the raw layer). */
export function paintSwamp(map, { sky = true } = {}) {
  const p = new PixBuf(map.W * S, map.H * S);
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) {
    const ch = map.at(c, r), x0 = c * S, y0 = r * S;
    if (ch === '#') terrace(p, x0, y0, map, c, r, false);
    else if (ch === 'S') terrace(p, x0, y0, map, c, r, true);
    else if (ch === '.') ruin(p, x0, y0, map, c, r);
    else if (ch === '=') walkway(p, x0, y0, map, c, r);
    else if (ch === 'R') roof(p, x0, y0, map, c, r);
    else if (ch === 'I') torii(p, x0, y0, map, c, r);
    else if (ch === 'T') brazier(p, x0, y0, map, c, r);
    else if (ch === '^') water(p, x0, y0, map, c, r);
    else if (ch === 'D') gate(p, x0, y0, map, c, r);
  }
  nuki(p, map);
  for (let r = 1; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.at(c, r) === '=' && map.at(c, r - 1) === ' ') railing(p, c * S, (r - 1) * S, map.at(c - 1, r) !== '=', map.at(c + 1, r) !== '=', c);
  pilings(p, map);
  flora(p, map);
  if (sky) { // bake: open-swamp pixels get the night sky
    const bg = paintSky(p.w, p.h);
    for (let i = 3; i < p.rgba.length; i += 4) if (p.rgba[i] < 255) { p.rgba[i - 3] = bg.rgba[i - 3]; p.rgba[i - 2] = bg.rgba[i - 2]; p.rgba[i - 1] = bg.rgba[i - 1]; p.rgba[i] = 255; }
  }
  return p;
}

/** Light points in tiles: braziers on stone carry a live flame ({flame: true}); hanging lanterns only glow. */
export function lanterns(map) {
  const out = [];
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.at(c, r) === 'T') out.push(map.solid(c, r + 1) ? { x: c + 0.53, y: r + 0.2, flame: true } : { x: c + 0.56, y: r + 0.5 });
  return out;
}

/** Night swamp backdrop of w x h art px: gradient, sparse stars, far tree line, twisted willow silhouettes, a ruined arch, mist. Deterministic. */
export function paintSky(w, h) {
  const p = new PixBuf(w, h), hor = Math.round(h * 0.74);
  for (let y = 0; y < h; y++) {
    const t = y / hor, k = t < 0.5 ? mix(SKY_TOP, SKY_MID, t / 0.5) : mix(SKY_MID, SKY_LOW, Math.min(1, (t - 0.5) / 0.5));
    for (let x = 0; x < w; x++) p.set(x, y, k);
  }
  for (let y = 0; y < hor * 0.45; y++) for (let x = 0; x < w; x++) { const v = hash2(x, y, 97); if (v < 0.0016) p.set(x, y, v < 0.0004 ? '#ffffff' : '#a8c0d0'); }
  for (let x = 0; x < w; x++) {                                                               // far tree line, lumpy canopy
    const a = Math.floor(x / 9), f = (x % 9) / 9, h0 = hash2(a, 4, 1), h1 = hash2(a + 1, 4, 1), y = Math.round(hor - 18 - (h0 + (h1 - h0) * f) * 26);
    for (let yy = y; yy < h; yy++) p.set(x, yy, '#16283a');
  }
  for (let x0 = 20; x0 < w; x0 += 150) {                                                      // ruined arches in the mist
    if (hash2(x0, 7, 2) < 0.4) continue;
    const ax = x0 + Math.floor(hash2(x0, 7, 3) * 60), ay = hor - 6;
    p.rect(ax, ay - 34, 30, 34, '#1d3142'); p.ellipse(ax + 15, ay - 12, 8, 14, '#1a2c3e'); p.rect(ax + 7, ay - 12, 16, 12, '#1a2c3e');
    p.rect(ax - 2, ay - 38, 34, 5, '#22394c'); for (let i = 0; i < 4; i++) if (hash2(ax, i, 4) < 0.5) p.rect(ax + i * 8, ay - 42, 6, 4, '#22394c');
  }
  const tree = (bx, seed, col, hi) => {                                                       // a twisted willow silhouette
    const th = Math.round(h * 0.45 + hash2(seed, 1, 1) * h * 0.2), lean = hash2(seed, 1, 2) < 0.5 ? -1 : 1;
    for (let y = 0; y < th; y++) { const t = y / th, cx = bx + Math.round(Math.sin(t * 3 + seed) * 6 * t + lean * t * t * 16), ww = Math.max(3, Math.round(9 - t * 6)); p.rect(cx - (ww >> 1), h - 1 - y, ww, 1, col); }
    const cx = bx + lean * 16, top = h - th;
    const lumps = [];
    for (let j = 0; j < 9; j++) lumps.push([cx - 34 + Math.floor(hash2(seed, j, 7) * 68), top - 8 + Math.floor(hash2(seed, j, 8) * 14), 8 + Math.floor(hash2(seed, j, 9) * 9)]);
    for (const [lx, ly, lr] of lumps) p.circle(lx, ly, lr, col);
    for (const [lx, ly, lr] of lumps) for (let k = -lr + 2; k < lr - 1; k += 3) { const len = 10 + Math.floor(hash2(lx + k, seed, 5) * 34); p.vline(lx + k, ly, lr + len, Math.abs(k) % 7 === 0 ? hi : col); }
  };
  for (let x = 30; x < w; x += 170) if (hash2(x, 9, 1) > 0.25) tree(x + Math.floor(hash2(x, 9, 2) * 60), x, '#0f1d2a', '#1a3040');
  for (let y = hor - 20; y < h; y++) for (let x = 0; x < w; x++) if (hash2(x >> 4, y >> 1, 3) < 0.35 + (y - hor) / 50) { const k = p.get(x, y); p.set(x, y, mix('#' + [k.r, k.g, k.b].map((v) => v.toString(16).padStart(2, '0')).join(''), '#6a8a94', 0.25)); } // mist bank
  for (let x = 60; x < w; x += 230) if (hash2(x, 11, 1) > 0.3) tree(x + Math.floor(hash2(x, 11, 2) * 80), x + 5000, '#070f17', '#0f2030');
  return p;
}
