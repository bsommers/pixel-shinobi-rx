// HUD from the Level 1-2 mockup (raw-specs README): top-left NEO portrait, segmented red health, cyan energy, red/blue vial slots,
// COMBO xN; top-right level label and minimap. Screen-space, drawn after the world.
import { PALETTE as P, TUNING as T } from '../core/defs.js';
import { hudFont } from './hud-font.js';

const LOSE_LINE = { 'stone-ruins': 'the ruins keep their secrets', 'castle-night': 'the castle keeps its secrets', boss: 'the Iron Oni stands unbroken', 'bamboo-night': 'the bamboo whispers on', 'swamp-night': 'the swamp swallows the unwary' };
const ENDING = ['The Iron Oni falls, and the keep goes quiet.', 'Neo sheathes the katana and walks out', 'under the moon, into the misty dawn.'];
const FONT = hudFont; // bundled Shinobi Pixel (Press Start 2P subset), monospace until it loads

function frame(g, x, y, w, h) {
  g.fillStyle = 'rgba(12,16,22,0.82)'; g.fillRect(x, y, w, h);
  g.strokeStyle = P.slate; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

export function drawHud(g, { W, H = 540, s, map, time, title, portrait, hasNext = false }) {
  const p = s.player;
  // portrait
  frame(g, 16, 16, 68, 68);
  if (portrait) { g.imageSmoothingEnabled = false; g.drawImage(portrait, 5, 0, 11, 15, 28, 20, 44, 60); } // head + beanie crop of the idle frame, 4x
  // name + health (2 segments per hp)
  g.fillStyle = P.paper; g.font = FONT(14); g.textBaseline = 'top'; g.fillText('NEO', 96, 18);
  const segs = p.maxHp * 2, full = Math.max(0, Math.round(p.hp * 2)), bw = 232, sw = (bw - 8) / segs;
  frame(g, 94, 36, bw + 4, 18);
  for (let i = 0; i < segs; i++) {
    const x = 98 + i * sw;
    g.fillStyle = i < full ? P.hpRed : '#3a1a20'; g.fillRect(x, 40, sw - 2, 10);
    if (i < full) { g.fillStyle = '#ff7b84'; g.fillRect(x, 40, sw - 2, 2); }
  }
  // energy
  frame(g, 94, 58, 184, 12);
  g.fillStyle = '#123038'; g.fillRect(98, 61, 176, 6);
  g.fillStyle = p.energy >= T.slash.cost ? P.cyan : '#3e7f8f'; g.fillRect(98, 61, 176 * (p.energy / T.energyMax), 6);
  g.fillStyle = '#e6fbff'; g.fillRect(98, 61, 176 * (p.energy / T.energyMax), 1);
  // vial slots (Q / E)
  for (const [i, kind, n, key] of [[0, 'red', p.red, 'Q'], [1, 'blue', p.blue, 'E']]) {
    const x = 96 + i * 38;
    frame(g, x, 76, 32, 32);
    g.globalAlpha = n > 0 ? 1 : 0.3; vial(g, x + 16, 92, kind, 1.2); g.globalAlpha = 1;
    g.font = FONT(8); g.fillStyle = P.paper; g.fillText(String(n), x + 23, 98); // 8 px: the pixel font's native size fits inside the slot
    g.fillStyle = '#8a96a3'; g.fillText(key, x + 3, 79);
  }
  // mallet time left (under the energy bar while it lasts)
  if (p.mallet > 0) {
    const k = p.mallet / T.mallet.dur;
    g.fillStyle = Math.floor(time * 8) % 2 && p.mallet < 2 ? '#8a6a3a' : '#ffc85a'; g.font = FONT(8); g.fillText('MALLET', 176, 76);
    frame(g, 226, 74, 100, 10); g.fillStyle = '#3a2a14'; g.fillRect(229, 77, 94, 4); g.fillStyle = '#ffc85a'; g.fillRect(229, 77, 94 * k, 4);
  }
  // combo (right of the vial slots: the pixel font is too wide for the portrait column) + score
  if (s.combo >= 2) {
    g.globalAlpha = Math.min(1, s.comboT / 0.4); g.fillStyle = P.amber; g.font = FONT(13);
    g.fillText(`COMBO x${s.combo}`, 176, 86 + Math.round(Math.sin(time * 18) * (s.comboT > T.comboWindow - 0.2 ? 2 : 0)));
    g.globalAlpha = 1;
  }
  g.fillStyle = '#8a96a3'; g.font = FONT(10); g.fillText(`SCORE ${String(s.score).padStart(6, '0')}`, 16, 118);

  // top right: level label + minimap
  g.textAlign = 'right'; g.fillStyle = P.paper; g.font = FONT(16); g.fillText(title.toUpperCase(), W - 16, 18); g.textAlign = 'left';
  const k = Math.max(1, Math.min(3, Math.floor(170 / map.W))), mw = map.W * k, mh = map.H * k, mx = W - 16 - mw - 8, my = 42;
  frame(g, mx, my, mw + 8, mh + 8);
  for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) {
    const solid = map.solid(c, r);
    if (!solid) { g.fillStyle = map.spike(c, r) ? '#6a2a30' : '#2a3440'; g.fillRect(mx + 4 + c * k, my + 4 + r * k, k, k); }
  }
  g.fillStyle = P.amber; g.fillRect(mx + 4 + Math.floor(map.goal.x) * k - 1, my + 4 + Math.floor(map.goal.y) * k - 1, k + 2, k + 2);
  for (const e of s.enemies) if (e.kind === 'guard' && !e.dead) { g.fillStyle = e.alert ? '#ff4a4a' : '#a04048'; g.fillRect(mx + 4 + e.x * k - 1, my + 4 + (e.y - 1) * k - 1, 3, 3); }
  if (Math.floor(time * 3) % 3) { g.fillStyle = '#ffffff'; g.fillRect(mx + 4 + p.x * k - 2, my + 4 + (p.y - 1) * k - 2, 4, 4); g.fillStyle = P.hpRed; g.fillRect(mx + 4 + p.x * k - 1, my + 4 + (p.y - 1) * k - 1, 2, 2); }

  // boss health: bottom centre, from his roar until he falls
  const boss = s.enemies.find((e) => e.kind === 'boss' && e.state !== 'sleep' && (!e.dead || e.deadT < 1.2));
  if (boss && !s.outcome) {
    const bw = 420, bx = (W - bw) / 2, by = H - 52;
    frame(g, bx, by, bw, 36);
    g.font = FONT(10); g.fillStyle = P.paper; g.fillText('THE IRON ONI', bx + 10, by + 6);
    g.fillStyle = '#3a1a20'; g.fillRect(bx + 10, by + 20, bw - 20, 8);
    g.fillStyle = boss.phase === 3 ? '#ff6a3a' : P.hpRed; g.fillRect(bx + 10, by + 20, (bw - 20) * Math.max(0, boss.hp) / boss.maxHp, 8);
    g.fillStyle = '#ff9ca0'; g.fillRect(bx + 10, by + 20, (bw - 20) * Math.max(0, boss.hp) / boss.maxHp, 2);
    for (const f of [1 / 3, 2 / 3]) { g.fillStyle = '#0b0f14'; g.fillRect(Math.round(bx + 10 + (bw - 20) * f), by + 20, 2, 8); } // phase marks
  }

  // outcome banner: the ending after the final stage
  if (s.outcome?.win && map.final) {
    const Wd = 640, Hd = 220, y0 = 150;
    frame(g, (W - Wd) / 2, y0, Wd, Hd);
    g.textAlign = 'center'; g.font = FONT(32); g.fillStyle = P.amber; g.fillText('THE END', W / 2, y0 + 22);
    g.font = FONT(12); g.fillStyle = P.paper;
    ENDING.forEach((line, i) => g.fillText(line, W / 2, y0 + 76 + i * 22));
    g.fillStyle = P.cyan; g.fillText(`SCORE ${s.score}   TAKEDOWNS ${s.takedowns}   TIME ${s.t.toFixed(1)}s`, W / 2, y0 + 150);
    g.fillStyle = '#8a96a3'; g.fillText('thanks for playing   R: play again', W / 2, y0 + 184);
    g.textAlign = 'left';
  } else if (s.outcome) {
    const win = s.outcome.win, Wd = 520;
    frame(g, (W - Wd) / 2, 200, Wd, 120);
    g.textAlign = 'center'; g.font = FONT(24); g.fillStyle = win ? P.amber : P.hpRed;
    g.fillText(win ? 'STAGE CLEAR' : 'NEO HAS FALLEN', W / 2, 224);
    g.font = FONT(12); g.fillStyle = P.paper;
    g.fillText(win ? `SCORE ${s.score}   TAKEDOWNS ${s.takedowns}   TIME ${s.t.toFixed(1)}s` : (LOSE_LINE[map.music] ?? LOSE_LINE[map.biome] ?? LOSE_LINE['stone-ruins']), W / 2, 264);
    g.fillStyle = '#8a96a3'; g.fillText(win && hasNext ? 'ENTER or tap: next stage   R: replay' : 'press R to play again', W / 2, 290);
    g.textAlign = 'left';
  }
  g.textBaseline = 'alphabetic';
}

/** Potion vial icon centred on (x, y); used by the world pickups and the HUD slots. */
export function vial(g, x, y, kind, scale = 1) {
  const c = kind === 'red' ? '#d8323c' : '#3a7bd5', hi = kind === 'red' ? '#ff7b84' : '#8fd0ff', s = 2 * scale;
  g.fillStyle = '#e8e6f0'; g.fillRect(x - 1 * s, y - 5 * s, 2 * s, 2 * s);   // cork
  g.fillStyle = '#9fb0c0'; g.fillRect(x - 1.5 * s, y - 3 * s, 3 * s, 1 * s); // neck
  g.fillStyle = c; g.fillRect(x - 2.5 * s, y - 2 * s, 5 * s, 6 * s);
  g.fillStyle = hi; g.fillRect(x - 1.5 * s, y - 1 * s, 1 * s, 3 * s);
}
