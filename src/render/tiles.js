// Procedural Stone Ruins art (@pixel_ruins_action palette): the whole static level painted once into one PixBuf, 16 px per tile.
// Node-safe (no DOM): test/render/tiles.test.mjs paints level01 and checks it. Animated things (torch flames, light, wisps,
// pickups, the exit glow) are drawn per frame by src/render/draw.js on top of this layer; torches() lists where they are.
import { PixBuf, hash2, shade, mix } from '../kits/art-kit/index.js';
import { paintCastle, lanterns } from './castle.js';
import { paintBamboo, lanterns as bambooLanterns } from './bamboo.js';
import { paintSwamp, lanterns as swampLanterns } from './swamp.js';

const tone = (c, d) => shade(c, 1 + d); // art-kit shade() takes a multiplier; d = -0.2 is 20% darker, +0.2 is 20% toward white
import { PALETTE as P, TILE_PX as S } from '../core/defs.js';

const BACK = '#232b34', BACK_MORTAR = '#12171d', VOID = '#090c10';
const STONE = '#566270', STONE_HI = '#7d8a96', STONE_LO = '#38414b', MORTAR = '#1b2129', EDGE = '#0b0f14';
const IRON = '#2c3138', IRON_HI = '#59636e';

/** Back wall: running-bond bricks in world pixel space so the pattern runs on across tiles. */
function backWall(p, x0, y0) {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const wx = x0 + x, wy = y0 + y, row = Math.floor(wy / 6), bx = wx + (row % 2) * 6, col = Math.floor(bx / 12);
    const mortar = wy % 6 === 5 || bx % 12 === 11;
    let c = mortar ? BACK_MORTAR : tone(BACK, (hash2(col, row, 3) - 0.5) * 0.22);
    if (!mortar && hash2(wx, wy, 9) < 0.05) c = tone(c, -0.15);                       // grit
    if (!mortar && wy % 6 === 0) c = tone(c, 0.12);                                   // brick top light
    if (!mortar && hash2(col, row, 17) < 0.06 && wy % 6 > 2) c = mix(c, P.moss, 0.45); // damp moss
    p.set(wx, wy, c);
  }
}

/** Dark alcove; the top corners of an alcove are rounded into an arch with a lit stone rim. */
function voidCell(p, x0, y0, map, c, r) {
  const v = (dc, dr) => map.at(c + dc, r + dr) === ' ';
  backWall(p, x0, y0);
  const R = 7, roundL = !v(0, -1) && !v(-1, 0), roundR = !v(0, -1) && !v(1, 0);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const inL = roundL && x < R && y < R && (R - x) ** 2 + (R - y) ** 2 > R * R;
    const inR = roundR && x >= S - R && y < R && (x - (S - 1 - R)) ** 2 + (R - y) ** 2 > R * R;
    if (inL || inR) continue;
    p.set(x0 + x, y0 + y, mix(VOID, '#141a22', Math.min(1, y / S * 0.6 + (v(0, 1) ? 0 : 0.3))));
  }
}

/** Front stone: big blocks (two courses per tile), lit top edge with moss tufts where open air is above. */
/** Tiles from (c, r) to the nearest open cell (0..3): deep rock is drawn darker so walkable edges pop. */
function depth(map, c, r) {
  for (let d = 1; d <= 3; d++) for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) if (!map.solid(c + dc, r + dr)) return d - 1;
  return 3;
}

function stone(p, x0, y0, map, c, r, tint = 0) {
  const open = (dc, dr) => !map.solid(c + dc, r + dr);
  tint -= depth(map, c, r) * 0.13;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const wx = x0 + x, wy = y0 + y, course = Math.floor(wy / 8), bx = wx + (course % 2) * 8, blk = Math.floor(bx / 16);
    const mortar = wy % 8 === 7 || bx % 16 === 15;
    let k = mortar ? MORTAR : tone(STONE, (hash2(blk, course, 7) - 0.5) * 0.25 + tint);
    if (!mortar) {
      if (wy % 8 === 0 || bx % 16 === 0) k = tone(k, 0.14);                          // chisel light, top-left
      else if (wy % 8 === 6 || bx % 16 === 14) k = tone(k, -0.18);                    // chisel shade, bottom-right
      if (hash2(wx, wy, 11) < 0.04) k = STONE_LO;
    }
    if (open(0, -1) && y < 2) k = y === 0 ? EDGE : STONE_HI;                           // walkable top
    if (open(0, -1) && y === 2 && hash2(wx, 0, 21) < 0.35) k = P.moss;                  // moss lip
    if (open(-1, 0) && x === 0) k = EDGE;
    if (open(1, 0) && x === S - 1) k = EDGE;
    if (open(0, 1) && y === S - 1) k = EDGE;
    p.set(wx, wy, k);
  }
  if (open(0, -1)) for (let x = 0; x < S; x++) if (hash2(x0 + x, y0, 33) < 0.18) p.set(x0 + x, y0 - 1, P.moss); // grass tufts above
}

function ledge(p, x0, y0, map, c, r) {
  backWall(p, x0, y0);
  for (let x = 0; x < S; x++) {
    const ends = (!map.oneway(c - 1, r) && x === 0) || (!map.oneway(c + 1, r) && x === S - 1);
    p.set(x0 + x, y0, EDGE); p.set(x0 + x, y0 + 1, ends ? EDGE : STONE_HI);
    for (let y = 2; y < 5; y++) p.set(x0 + x, y0 + y, ends ? EDGE : tone(STONE, (hash2(x0 + x, y, 4) - 0.5) * 0.2));
    p.set(x0 + x, y0 + 5, EDGE);
    if (x % 5 === 2) p.set(x0 + x, y0 + 6, [0, 0, 0, 128]);
  }
}

function spikes(p, x0, y0) {
  backWall(p, x0, y0);
  for (let i = 0; i < 4; i++) {
    const cx = x0 + 2 + i * 4;
    for (let h = 0; h < 8; h++) {
      const half = Math.floor((8 - h) / 4);
      for (let dx = -half; dx <= half; dx++) p.set(cx + dx, y0 + S - 1 - h, dx < 0 ? IRON_HI : dx > 0 ? EDGE : '#8a96a3');
    }
  }
}

function grate(p, x0, y0, map, c, r) {
  backWall(p, x0, y0);
  const top = map.at(c, r - 1) !== 'I';
  for (let x = 1; x < S; x += 4) for (let y = top ? 3 : 0; y < S; y++) { p.set(x0 + x, y0 + y, IRON); p.set(x0 + x + 1, y0 + y, IRON_HI); }
  if (top) { p.rect(x0, y0 + 1, S, 2, IRON); p.hline(x0, y0 + 1, S, IRON_HI); }
  for (let y = 7; y < S; y += 8) p.hline(x0, y0 + y, S, IRON);
}

function sconce(p, x0, y0) {
  backWall(p, x0, y0);
  p.rect(x0 + 6, y0 + 8, 4, 2, IRON); p.rect(x0 + 7, y0 + 10, 2, 5, IRON); p.set(x0 + 7, y0 + 8, IRON_HI);
}

/** Exit gate (2 tiles tall): a dark arched passage with a raised portcullis; draw.js adds the glow. */
function gate(p, x0, y0, map, c, r) {
  backWall(p, x0, y0);
  const top = map.at(c, r - 1) !== 'D';
  for (let y = 0; y < S; y++) for (let x = 1; x < S - 1; x++) {
    const dy = top ? 15 - y : 99, dx = Math.abs(x - 7.5);
    if (top && dx * dx + (16 - y) * (16 - y) * 0.6 > 64) continue;                 // arch
    p.set(x0 + x, y0 + y, mix('#05070a', '#0f2a33', y / 16 * (top ? 0.4 : 1)));
    void dy;
  }
  if (top) for (let x = 2; x < S - 2; x += 3) p.vline(x0 + x, y0 + 4, 3, IRON_HI);   // raised portcullis teeth
  p.vline(x0, y0, S, STONE_HI); p.vline(x0 + S - 1, y0, S, STONE_HI);
}

/** Paint the static level layer: a PixBuf of (W*16) x (H*16) px. map.biome picks the painter; for the outdoor biomes ('castle-night', 'bamboo-night', 'swamp-night') {sky: false} leaves open sky
 *  transparent so the renderer can scroll a parallax sky behind it (Stone Ruins is always fully opaque). */
export function paintLevel(map, opts = {}) {
  if (map.biome === 'castle-night') return paintCastle(map, opts);
  if (map.biome === 'bamboo-night') return paintBamboo(map, opts);
  if (map.biome === 'swamp-night') return paintSwamp(map, opts);
  const p = new PixBuf(map.W * S, map.H * S);
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) {
    const ch = map.at(c, r), x0 = c * S, y0 = r * S;
    if (ch === '#') stone(p, x0, y0, map, c, r);
    else if (ch === 'S') stone(p, x0, y0, map, c, r, 0.04);
    else if (ch === ' ') voidCell(p, x0, y0, map, c, r);
    else if (ch === '=') ledge(p, x0, y0, map, c, r);
    else if (ch === '^') spikes(p, x0, y0);
    else if (ch === 'I') grate(p, x0, y0, map, c, r);
    else if (ch === 'T') sconce(p, x0, y0);
    else if (ch === 'D') gate(p, x0, y0, map, c, r);
    else backWall(p, x0, y0);
  }
  // second pass: grass tufts painted above stone may have been overwritten by later back-wall cells; redo tops
  for (let r = 1; r < map.H; r++) for (let c = 0; c < map.W; c++)
    if (map.solid(c, r) && !map.solid(c, r - 1)) for (let x = 0; x < S; x++) if (hash2(c * S + x, r * S, 33) < 0.18) p.set(c * S + x, r * S - 1, P.moss);
  return p;
}

/** Torch flame anchor points, in tiles (outdoor biomes: the painted lanterns' glow points; draw.js draws a flame only where an entry says {flame: true}, e.g. swamp braziers). */
export function torches(map) {
  if (map.biome === 'castle-night') return lanterns(map);
  if (map.biome === 'bamboo-night') return bambooLanterns(map);
  if (map.biome === 'swamp-night') return swampLanterns(map);
  const out = [];
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.at(c, r) === 'T') out.push({ x: c + 0.5, y: r + 0.45 });
  return out;
}
