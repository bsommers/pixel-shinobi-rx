// Browser renderer: camera, static level layer, torchlight, wisps, pickups, cast sprites, slash arcs, then the HUD.
// Reads only game.snapshot() and game.map (never mutates the sim). World is drawn at ZOOM screen px per art px.
// Without OffscreenCanvas/ImageData (Node tests) it draws plain rectangles only, so main.js runs headless against a stub canvas.
import { TILE_PX, PALETTE as P, TUNING as T } from '../core/defs.js';
import { paintLevel, torches } from './tiles.js';
import * as castleArt from './castle.js';
import * as bambooArt from './bamboo.js';
import * as swampArt from './swamp.js';
import { buildCast, SPRITE_W, SPRITE_H, FOOT_ROW } from './sprites.js';
import { createFacingView } from '../kits/character-kit/humanoid.js';
import { drawHud, vial } from './hud.js';
import { createNeoSheet } from './neo-sheet.js';

export const ZOOM = 2;
const U = TILE_PX * ZOOM; // screen px per tile
const SKY_PARALLAX = 0.3;
const BRUTE_SCALE = 1.3; // the Cask Brute over the 20x32 rig (his sim body is TUNING.brute.w x h)
const ONI_SCALE = 1.45; // the Iron Oni is drawn this much larger than the 20x32 rig (his sim body is TUNING.boss.w x h) // outdoor night skies scroll at 30% of the camera
// Outdoor biomes: their painter's parallax sky and moon, the moon's screen spot, and the night tint laid over the scene.
const OUTDOOR = {
  'castle-night': { art: castleArt, moon: [0.42, 96], tint: 'rgba(6,10,34,0.16)' },
  'bamboo-night': { art: bambooArt, moon: [0.2, 56], tint: 'rgba(4,16,22,0.2)' },
  'swamp-night': { art: swampArt, moon: [0.33, 48], tint: 'rgba(6,14,26,0.22)' },
};
const CAN = typeof OffscreenCanvas === 'function' && typeof ImageData === 'function';

function toCanvas(pb) {
  const cv = new OffscreenCanvas(pb.w, pb.h);
  cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pb.rgba), pb.w, pb.h), 0, 0);
  return cv;
}

/** opts.neoArt() -> settings.gfx: '32bit' (default) draws Neo from the painted sheet (src/render/neo-sheet.js), '16bit' the pixel rig. */
export function createRenderer(canvas, { neoArt = () => '32bit' } = {}) {
  const g = canvas.getContext('2d');
  const cast = CAN ? mapSets(buildCast()) : null;
  const neoSheet = CAN ? createNeoSheet() : null;
  const levelCache = new WeakMap();
  let cam = null, views = new Map(), lastMap = null, time = 0;

  function mapSets(sets) { // PixBuf frames -> canvases
    const out = {};
    for (const [id, s] of Object.entries(sets)) out[id] = { right: conv(s.right), left: conv(s.left) };
    return out;
    function conv(byAnim) { return Object.fromEntries(Object.entries(byAnim).map(([n, fr]) => [n, fr.map(toCanvas)])); }
  }
  function layerFor(map) {
    let l = levelCache.get(map);
    if (!l) {
      const out = OUTDOOR[map.biome] ?? null;
      l = { outdoor: out, img: CAN ? toCanvas(paintLevel(map, { sky: false })) : null, torches: torches(map), sky: null };
      if (out && CAN) { // parallax backdrop: as wide as the screen plus the 30% of the level the camera will travel
        const sw = Math.ceil((map.W * TILE_PX - canvas.width / ZOOM) * SKY_PARALLAX + canvas.width / ZOOM) + 2;
        l.sky = { img: toCanvas(out.art.paintSky(sw, map.H * TILE_PX)), w: sw, h: map.H * TILE_PX, moon: toCanvas(out.art.paintMoon()) };
      }
      levelCache.set(map, l);
    }
    return l;
  }
  function viewFor(key) { let v = views.get(key); if (!v) { v = createFacingView(); views.set(key, v); } return v; }

  function sprite(id, key, body, dt, sx, sy, alpha = 1, forceFace) {
    const v = viewFor(key).update({ x: body.x, y: body.y, mode: body.mode, stunned: body.stunned }, dt);
    const facing = forceFace ? (forceFace > 0 ? 'right' : 'left') : v.facing;
    g.globalAlpha = alpha;
    if (id === 'neo' && neoArt() === '32bit' && neoSheet.draw(g, body, v.anim, dt, sx, sy, body.face)) { g.globalAlpha = 1; return; }
    const frames = cast[id][facing][v.anim] ?? cast[id][facing].idle, fr = frames[v.index % frames.length];
    g.drawImage(fr, Math.round(sx - (SPRITE_W / 2) * ZOOM), Math.round(sy - (FOOT_ROW + 1) * ZOOM), SPRITE_W * ZOOM, SPRITE_H * ZOOM);
    g.globalAlpha = 1;
  }

  function glow(x, y, r, color, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color.replace('A', a)); gr.addColorStop(1, color.replace('A', 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function slashArc(cx, cy, face, k, color, width, reach = T.slash.reach) {
    // crescent sweeping from overhead to low-front; k = 0..1 swing progress
    const a0 = -1.9, a1 = 1.0, a = a0 + (a1 - a0) * Math.min(1, k * 1.4);
    g.save(); g.translate(cx, cy); g.scale(face, 1);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = color; g.globalAlpha = (1 - k) * (0.9 - i * 0.25); g.lineWidth = width - i * 2;
      g.beginPath(); g.arc(0, 0, reach * U * (0.78 - i * 0.07), Math.max(a0, a - 1.3), a); g.stroke();
    }
    g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  return {
    reset() { cam = null; views = new Map(); neoSheet?.reset(); },
    draw(game, dt, extra = {}) {
      time += dt;
      const W = canvas.width, H = canvas.height;
      g.imageSmoothingEnabled = false;
      g.fillStyle = P.shadow; g.fillRect(0, 0, W, H);
      if (!game) return;
      if (!CAN) return drawPlain(game);
      const map = game.map, s = game.snapshot(), p = s.player, layer = layerFor(map);
      if (map !== lastMap) { lastMap = map; cam = null; views = new Map(); }
      // camera: lead in the facing direction, clamp to the level
      const lw = map.W * U, lh = map.H * U;
      const tx = Math.max(0, Math.min(lw - W, p.x * U - W / 2 + p.face * 2 * U)), ty = Math.max(0, Math.min(lh - H, (p.y - 1) * U - H * 0.55));
      cam = cam ? { x: cam.x + (tx - cam.x) * Math.min(1, dt * 6), y: cam.y + (ty - cam.y) * Math.min(1, dt * 4) } : { x: tx, y: ty };
      const ox = -Math.round(cam.x), oy = -Math.round(cam.y), X = (x) => x * U + ox, Y = (y) => y * U + oy;

      if (layer.sky) g.drawImage(layer.sky.img, Math.round(ox * SKY_PARALLAX), Math.round(oy * SKY_PARALLAX), layer.sky.w * ZOOM, layer.sky.h * ZOOM);
      if (layer.sky) g.drawImage(layer.sky.moon, Math.round(W * layer.outdoor.moon[0]), layer.outdoor.moon[1], 48 * ZOOM, 48 * ZOOM); // fixed to the screen
      g.drawImage(layer.img, ox, oy, lw, lh);

      // exit glow, or iron bars while a boss still lives
      if (s.sealed) sealedGate(X(map.goal.x), Y(map.goal.y));
      else glow(X(map.goal.x), Y(map.goal.y), 2.2 * U, 'rgba(124,232,255,A)', 0.22 + 0.06 * Math.sin(time * 3));
      // pickups (bobbing vials)
      for (const k of s.pickups) {
        const bx = X(k.x), by = Y(k.y) + Math.sin(time * 3 + k.x) * 3;
        if (k.kind === 'mallet') { glow(bx, by, 1.1 * U, 'rgba(255,200,90,A)', 0.45); mallet(bx - 0.1 * U, by + 0.35 * U, 0.35, 0.8); continue; }
        glow(bx, by, 0.8 * U, k.kind === 'red' ? 'rgba(216,50,60,A)' : 'rgba(58,123,213,A)', 0.35);
        vial(g, bx, by, k.kind);
      }
      // guards: sight cone while unaware (the stealth read), then the sprite
      for (const e of s.enemies) {
        if (e.kind !== 'guard') continue;
        const ex = X(e.x), ey = Y(e.y);
        if (e.dead) { if (e.deadT < 1) { sprite('guard', 'g' + e.id, { ...e, mode: 'ground', stunned: true }, dt, ex, ey, 1 - e.deadT, e.face); smoke(ex, ey - U, e.deadT); } continue; }
        if (!e.alert) {
          g.save(); g.globalAlpha = 0.10 + 0.04 * Math.sin(time * 4); g.fillStyle = P.amber;
          g.beginPath(); g.moveTo(ex, ey - 1.3 * U); g.lineTo(ex + e.face * T.guard.sight * U, ey - 2.4 * U); g.lineTo(ex + e.face * T.guard.sight * U, ey - 0.1 * U); g.closePath(); g.fill(); g.restore();
        }
        sprite('guard', 'g' + e.id, { ...e, mode: 'ground', stunned: e.state === 'hurt' }, dt, ex, ey, 1, e.face);
        if (e.state === 'windup' || e.state === 'strike') { g.fillStyle = '#ff4a4a'; g.font = 'bold 20px monospace'; g.textAlign = 'center'; g.fillText('!', ex, ey - 2.1 * U); g.textAlign = 'left'; }
        if (e.state === 'strike') slashArc(ex, ey - 0.9 * U, e.face, 1 - Math.max(0, e.timer) / T.guard.strike, '#c8d0dc', 4);
        if (e.alert && e.hp < e.maxHp) { g.fillStyle = '#000a'; g.fillRect(ex - 12, ey - 1.95 * U, 24, 4); g.fillStyle = P.hpRed; g.fillRect(ex - 12, ey - 1.95 * U, 24 * e.hp / e.maxHp, 4); }
      }
      for (const e of s.enemies) if (e.kind === 'boss') drawBoss(e, dt, X(e.x), Y(e.y));
      for (const w of s.waves ?? []) shockwave(X(w.x), Y(w.y), w.dir);
      for (const e of s.enemies) if (e.kind === 'brute') drawBrute(e, dt, X(e.x), Y(e.y));
      for (const c of s.barrels ?? []) cask(X(c.x), Y(c.y) - T.cask.r * U, c.rot);
      // Neo (blinks while invulnerable)
      const blink = p.inv > 0 && Math.floor(time * 20) % 2 === 0;
      if (!blink) sprite('neo', 'neo', { ...p, win: !!s.outcome?.win }, dt, X(p.x), Y(p.y), 1, p.atk >= 0 ? p.face : 0);
      if (p.mallet > 0) { // the mallet: carried on the shoulder, swung overhead and down in front; it blinks in its last 2 s
        const k = p.atk >= 0 && p.swingM ? Math.min(1, p.atk / T.mallet.to) : -1, ang = k < 0 ? -0.45 : -2.1 + 4.0 * (1 - (1 - k) ** 2);
        if (!(p.mallet < 2 && Math.floor(time * 8) % 2)) mallet(X(p.x) + p.face * 0.2 * U, Y(p.y) - 1.0 * U, p.face * ang, 1);
        if (k >= 0) slashArc(X(p.x), Y(p.y) - 0.8 * U, p.face, p.atk / T.mallet.swing, 'rgba(255,200,90,1)', 7, T.mallet.reach);
      } else if (p.atk >= 0) slashArc(X(p.x), Y(p.y) - 0.95 * U, p.face, p.atk / T.slash.dur, 'rgba(124,232,255,1)', 6);
      // wisps
      for (const e of s.enemies) if (e.kind === 'wisp') {
        const wx = X(e.x), wy = Y(e.y);
        glow(wx, wy, 1.2 * U, 'rgba(124,232,255,A)', 0.45);
        g.fillStyle = '#e6fbff'; g.beginPath(); g.arc(wx, wy, 5 + Math.sin(time * 8) * 1.2, 0, Math.PI * 2); g.fill();
      }
      // lighting: cool darkness, warm torch pools, vignette
      g.fillStyle = layer.outdoor ? layer.outdoor.tint : 'rgba(8,12,20,0.38)'; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      for (const t of layer.torches) {
        const fx = X(t.x), fy = Y(t.y), fl = 0.85 + 0.15 * Math.sin(time * 11 + t.x * 7) * Math.sin(time * 7.3 + t.x);
        if (fx < -4 * U || fx > W + 4 * U) continue;
        glow(fx, fy, 4.2 * U * fl, 'rgba(245,158,45,A)', 0.20);
        glow(fx, fy, 1.1 * U, 'rgba(255,200,90,A)', 0.5);
      }
      glow(X(p.x), Y(p.y) - 0.9 * U, 3 * U, 'rgba(124,160,200,A)', 0.07); // faint rim light around Neo
      g.globalCompositeOperation = 'source-over';
      for (const t of layer.torches) if (!layer.outdoor || t.flame) flame(X(t.x), Y(t.y)); // outdoor lanterns are painted (only their glow is dynamic); braziers burn
      const vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      if (extra.hurtFlash > 0) { g.fillStyle = `rgba(216,50,60,${0.35 * extra.hurtFlash})`; g.fillRect(0, 0, W, H); }

      drawHud(g, { W, H, s, map, time, title: extra.title ?? 'Level 1-2: Stone Ruins', hasNext: !!extra.hasNext, portrait: cast?.neo.right.idle[0] });
    },
  };

  function drawPlain(game) { // headless fallback: flat rectangles, no gradients or images
    const s = game.snapshot(), map = game.map, ox = -s.player.x * U + canvas.width / 2;
    g.fillStyle = P.slate; for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) if (map.solid(c, r)) g.fillRect(c * U + ox, r * U, U, U);
    g.fillStyle = '#c8202a'; g.fillRect(s.player.x * U + ox - 0.35 * U, (s.player.y - 1.7) * U, 0.7 * U, 1.7 * U);
  }

  function oniFrame(e, dt) {
    const v = viewFor('b' + e.id).update({ x: e.x, y: e.y, mode: e.ground === false ? 'air' : 'ground', stunned: e.state === 'stagger' || e.state === 'roar' }, dt);
    const set = cast.oni[e.face > 0 ? 'right' : 'left'], frames = set[v.anim] ?? set.idle;
    return frames[v.index % frames.length];
  }
  function oniAt(fr, sx, sy, alpha = 1) {
    const w = SPRITE_W * ZOOM * ONI_SCALE, h = SPRITE_H * ZOOM * ONI_SCALE;
    g.globalAlpha = alpha; g.drawImage(fr, Math.round(sx - w / 2), Math.round(sy - (FOOT_ROW + 1) * ZOOM * ONI_SCALE), w, h); g.globalAlpha = 1;
  }
  function drawBoss(e, dt, ex, ey) {
    const B = T.boss;
    if (e.dead) { if (e.deadT < 1.6) { oniAt(oniFrame({ ...e, state: 'stagger' }, dt), ex, ey, 1 - e.deadT / 1.6); smoke(ex, ey - 1.2 * U, Math.min(1, e.deadT)); } return; }
    const fr = oniFrame(e, dt);
    if (e.state !== 'sleep') { // the locked arena: a red shimmer on its open edge
      const ax = X(e.a0), sh = 0.25 + 0.1 * Math.sin(time * 6);
      g.fillStyle = `rgba(255,70,50,${sh})`; for (let i = 0; i < 6; i++) g.fillRect(Math.round(ax - 2 + Math.sin(time * 5 + i) * 2), Math.round(ey - (i + 1) * 0.5 * U), 3, Math.round(0.4 * U));
    }
    if (e.state === 'windup') { // the telegraph: a red aura that swells until he moves
      const k = 1 - Math.max(0, e.timer) / (e.move === 'cut' ? B.cutWindup : e.move === 'spin' ? B.spinWindup : B.windup);
      g.globalCompositeOperation = 'lighter'; glow(ex, ey - 1.2 * U, (1.6 + k) * U, 'rgba(255,60,40,A)', 0.2 + 0.3 * k); g.globalCompositeOperation = 'source-over';
    }
    if (e.state === 'dash') for (let i = 3; i >= 1; i--) oniAt(fr, ex - e.face * i * 0.6 * U, ey, 0.12 * (4 - i)); // afterimages
    oniAt(fr, ex, ey);
    if (e.flash > 0) { g.globalCompositeOperation = 'lighter'; oniAt(fr, ex, ey, e.flash / 0.15 * 0.8); g.globalCompositeOperation = 'source-over'; }
    if (e.state === 'windup') { g.fillStyle = '#ff4a4a'; g.font = 'bold 26px monospace'; g.textAlign = 'center'; g.fillText('!', ex, ey - (B.h + 0.9) * U); g.textAlign = 'left'; }
    if (e.state === 'stagger') { g.fillStyle = '#ffd24a'; for (let i = 0; i < 3; i++) { const a = time * 5 + i * 2.1; g.fillRect(ex + Math.cos(a) * 0.7 * U - 2, ey - (B.h + 0.3) * U + Math.sin(a) * 4, 4, 4); } }
    if (e.state === 'cut') slashArc(ex, ey - 1.2 * U, e.face, 1 - Math.max(0, e.timer) / B.cutStrike, '#ff8a6a', 7, B.cutReach);
    if (e.state === 'spin') for (const f of [-1, 1]) slashArc(ex, ey - 0.8 * U, f, 1 - Math.max(0, e.timer) / B.cutStrike, '#ff8a6a', 6, B.cutReach);
  }
  function drawBrute(e, dt, ex, ey) {
    const v = viewFor('k' + e.id).update({ x: e.x, y: e.y, mode: 'ground', stunned: false }, dt);
    const set = cast.brute[e.face > 0 ? 'right' : 'left'], frames = e.state === 'lift' ? set.idle : set[v.anim] ?? set.idle, fr = frames[v.index % frames.length];
    const w = SPRITE_W * ZOOM * BRUTE_SCALE, h = SPRITE_H * ZOOM * BRUTE_SCALE, draw = (a) => { g.globalAlpha = a; g.drawImage(fr, Math.round(ex - w / 2), Math.round(ey - (FOOT_ROW + 1) * ZOOM * BRUTE_SCALE), w, h); g.globalAlpha = 1; };
    if (e.dead) { if (e.deadT < 1) { draw(1 - e.deadT); smoke(ex, ey - U, e.deadT); } return; }
    if (e.state === 'lift') { // the telegraph: the cask rises over his head, a "!" above it
      const k = 1 - Math.max(0, e.timer) / T.brute.lift;
      cask(ex + e.face * 0.2 * U, ey - (T.brute.h + 0.2 + 0.4 * k) * U, k * 3);
      g.fillStyle = '#ff4a4a'; g.font = 'bold 20px monospace'; g.textAlign = 'center'; g.fillText('!', ex, ey - (T.brute.h + 1.4) * U); g.textAlign = 'left';
    }
    draw(1);
    if (e.flash > 0) { g.globalCompositeOperation = 'lighter'; draw(e.flash / 0.15 * 0.8); g.globalCompositeOperation = 'source-over'; }
    if (e.state !== 'idle' && e.hp < e.maxHp) { g.fillStyle = '#000a'; g.fillRect(ex - 16, ey - (T.brute.h + 0.25) * U, 32, 4); g.fillStyle = P.hpRed; g.fillRect(ex - 16, ey - (T.brute.h + 0.25) * U, 32 * e.hp / e.maxHp, 4); }
  }
  function cask(cx, cy, rot) { // an iron-banded sake cask seen end-on, rolling: a wooden disc, two hoops and a spinning stave mark
    const r = T.cask.r * U;
    g.globalCompositeOperation = 'lighter'; glow(cx, cy, r * 2.2, 'rgba(245,158,45,A)', 0.18); g.globalCompositeOperation = 'source-over'; // warm read on dark stone
    g.fillStyle = '#f0d4a0'; g.beginPath(); g.arc(cx, cy, r + 2, 0, Math.PI * 2); g.fill();   // light rim
    g.fillStyle = '#3a2414'; g.beginPath(); g.arc(cx, cy, r + 1, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c4884a'; g.beginPath(); g.arc(cx, cy, r - 1, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#5a5f6a'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r - 2, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#c89a5a'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r * 0.45, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#4a2e1a'; g.lineWidth = 2;
    for (const a of [rot, rot + Math.PI / 2]) { g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5); g.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2)); g.stroke(); }
    g.fillStyle = '#d8b48a'; g.fillRect(Math.round(cx - r * 0.5), Math.round(cy - r * 0.7), 3, 2); // highlight
  }
  function mallet(hx, hy, ang, sc) { // a wooden war mallet: handle from the hand (hx, hy), head at the far end; ang 0 = straight up
    g.save(); g.translate(hx, hy); g.rotate(ang); g.scale(sc, sc);
    const L = 1.15 * U, hw = 0.32 * U, hh = 0.24 * U;
    g.fillStyle = '#2a1a10'; g.fillRect(-3, -L, 6, L + 3);
    g.fillStyle = '#7a4e2a'; g.fillRect(-2, -L, 4, L + 2);
    g.fillStyle = '#2a1a10'; g.fillRect(-hw - 1, -L - hh - 1, 2 * hw + 2, 2 * hh + 2);
    g.fillStyle = '#b07a44'; g.fillRect(-hw, -L - hh, 2 * hw, 2 * hh);
    g.fillStyle = '#5a5f6a'; g.fillRect(-hw, -L - hh, 3, 2 * hh); g.fillRect(hw - 3, -L - hh, 3, 2 * hh); // iron caps
    g.fillStyle = '#e0b07a'; g.fillRect(-hw + 4, -L - hh + 2, 2 * hw - 8, 2);
    g.restore();
  }
  function shockwave(wx, wy, dir) { // a low crescent of dust and red light rolling along the floor
    const h = T.boss.waveH * U;
    g.globalCompositeOperation = 'lighter'; glow(wx, wy - h * 0.4, 0.9 * U, 'rgba(255,90,50,A)', 0.45); g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#ffb08a';
    for (let i = 0; i < 4; i++) { const hh = h * (1 - i * 0.22); g.globalAlpha = 0.9 - i * 0.2; g.fillRect(Math.round(wx - dir * i * 7 - 3), Math.round(wy - hh), 6, Math.round(hh)); }
    g.globalAlpha = 1;
  }
  function sealedGate(gx, gy) { // iron bars across the 2-tile gate, a faint red seal glow
    glow(gx, gy, 1.6 * U, 'rgba(216,50,60,A)', 0.14 + 0.05 * Math.sin(time * 4));
    g.fillStyle = '#2c3140'; g.fillRect(Math.round(gx - 0.5 * U), Math.round(gy - U), U, 4); g.fillRect(Math.round(gx - 0.5 * U), Math.round(gy + 0.2 * U), U, 4);
    for (let i = 0; i < 4; i++) { const bx = Math.round(gx - 0.5 * U + 3 + i * (U - 6) / 3); g.fillStyle = '#4a5468'; g.fillRect(bx - 2, Math.round(gy - U), 4, 2 * U); g.fillStyle = '#8a96aa'; g.fillRect(bx - 2, Math.round(gy - U), 1, 2 * U); }
  }

  function flame(fx, fy) {
    const h = 7 + Math.sin(time * 13 + fx) * 2;
    g.fillStyle = '#f59e2d'; g.beginPath(); g.ellipse(fx, fy - 2, 4, h * 0.8, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe08a'; g.beginPath(); g.ellipse(fx, fy, 2, h * 0.45, 0, 0, Math.PI * 2); g.fill();
  }
  function smoke(x, y, k) {
    g.fillStyle = `rgba(160,170,185,${0.4 * (1 - k)})`;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.3) * k * 22, y - k * 18 + Math.sin(i * 2.1) * k * 10, 6 + k * 8, 0, Math.PI * 2); g.fill(); }
  }
}
