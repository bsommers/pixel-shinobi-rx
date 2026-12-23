// Pixel Shinobi Rx sim: tile platformer with katana combat and stealth takedowns. Pure, deterministic, DOM-free (botplay runs it headless).
// Contract (docs/BOTPLAY.md): createGame({seed, level, bus}) -> { update(dt, input), snapshot(), clone(), t, ticks, score, outcome }
//   input = { dx in [-1,1], dy, jump, attack, heal, mana } (dy < -0.5 also jumps); outcome = null | {win, reason}; snapshot().player = {x, y, hp, ...}.
// Extra (static, shared by clones): game.map (parsed level) and game.nav(x, y) (path cost to the exit, used by the bot).
import { TUNING as T } from '../core/defs.js';
import { parseLevel } from '../levels/level.js';
import { LEVEL01 } from '../levels/level01.js';
import { makeBoss, stepBoss, stepWaves, slashBosses } from './boss.js';
import { makeBrute, stepBarrels, swingBarrels } from './barrels.js';

export const DEFAULT_LEVEL = LEVEL01;
const EPS = 1e-4;

function rng(seed) { // mulberry32
  let s = seed | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Initial plain-data state (cloneable). Static map data lives in `map`, not here. */
export function initState(level, map, seed = 1) {
  const rand = rng(seed), guards = [], wisps = [], bosses = [], brutes = [];
  for (const e of level.entities ?? []) {
    const n = Math.max(1, Math.round(e.count ?? 1));
    for (let i = 0; i < n; i++) {
      if (e.kind === 'boss') bosses.push(makeBoss({ ...e, x: e.x + i * 1.6 }, bosses.length, seed));
      else if (e.kind === 'brute') { if (i === 0) brutes.push(makeBrute(e, brutes.length)); } // one per tower: count never stacks brutes
      else if (e.kind === 'guard') {
        const x = e.x + i * 1.6;
        guards.push({ id: guards.length, x, y: e.y, vx: 0, vy: 0, face: rand() < 0.5 ? -1 : 1, hp: e.hp ?? 3, maxHp: e.hp ?? 3,
          speed: e.speed ?? 2, x0: x, range: e.range ?? 3, state: 'patrol', timer: 0, alert: false, dead: false, deadT: 0, struck: false, ground: false });
      } else { // 'wisp', and the legacy kind-less entity: a spirit bobbing up and down its column
        const ranged = typeof e.range === 'number';
        const lo = ranged ? e.y - e.range : 0, hi = ranged ? e.y + e.range : map.H;
        const y = ranged ? lo + ((i / n + rand() * 0.5) % 1) * (hi - lo) : ((((e.y ?? 0) + (i * map.H) / n) % map.H) + map.H) % map.H;
        wisps.push({ x: e.x, y, lo, hi, dir: rand() < 0.5 ? -1 : 1, speed: e.speed ?? 2 });
      }
    }
  }
  const hp = level.playerHp ?? T.playerHp;
  return {
    t: 0, ticks: 0, score: 0, outcome: null, kills: 0, takedowns: 0, combo: 0, comboT: 0, hitCount: 0,
    player: { x: map.spawn.x, y: map.spawn.y, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, cut: false,
      hp, maxHp: hp, energy: T.energyMax, inv: 0, atkT: -1, atkCd: 0, hitIds: [], mallet: 0, swingM: false, red: 1, blue: 1, prevHeal: false, prevMana: false,
      safe: { x: map.spawn.x, y: map.spawn.y } },
    guards, wisps, bosses, waves: [], brutes, barrels: [], caskId: 0, smashed: 0, pickups: map.pickups.map((p) => ({ ...p, taken: false })),
  };
}

// ---- tile collision: a body {x, y(feet), vx, vy} with half-width hw and height h ------------------------------------------
function moveBody(map, b, dt, hw, h, { stepUp = false } = {}) {
  const rowsOf = (y) => [Math.floor(y - h + EPS), Math.floor(y - EPS)];
  // X
  let nx = b.x + b.vx * dt;
  if (b.vx !== 0) {
    const dir = Math.sign(b.vx), edge = nx + dir * hw, c = Math.floor(dir > 0 ? edge - EPS : edge + EPS);
    const [r0, r1] = rowsOf(b.y);
    let blocked = false, onlyBottom = true;
    for (let r = r0; r <= r1; r++) if (map.solid(c, r)) { blocked = true; if (r !== r1) onlyBottom = false; }
    if (blocked && stepUp && b.ground && onlyBottom) {
      const [q0, q1] = rowsOf(b.y - 1);
      let free = true; for (let r = q0; r <= q1; r++) if (map.solid(c, r) || map.solid(Math.floor(b.x - hw + EPS), r) || map.solid(Math.floor(b.x + hw - EPS), r)) free = false;
      if (free) { b.y = Math.floor(b.y - EPS); blocked = false; } // climb a 1-tile riser (stairs)
    }
    if (blocked) { nx = dir > 0 ? c - hw : c + 1 + hw; b.vx = 0; }
  }
  b.x = nx;
  // Y
  const c0 = Math.floor(b.x - hw + EPS), c1 = Math.floor(b.x + hw - EPS);
  let ny = b.y + b.vy * dt;
  b.ground = false;
  if (b.vy >= 0) {
    for (let r = Math.ceil(b.y - EPS); r <= Math.floor(ny); r++) {
      let land = false;
      for (let c = c0; c <= c1; c++) if (map.solid(c, r) || (map.oneway(c, r) && b.y <= r + EPS && !b.drop)) land = true;
      if (land) { ny = r; b.vy = 0; b.ground = true; break; }
    }
  } else {
    for (let r = Math.floor(b.y - h - EPS); r >= Math.floor(ny - h); r--) {
      let hit = false; for (let c = c0; c <= c1; c++) if (map.solid(c, r)) hit = true;
      if (hit) { ny = r + 1 + h; b.vy = 0; break; }
    }
  }
  b.y = ny;
}

const overlaps = (ax0, ax1, ay0, ay1, bx0, bx1, by0, by1) => ax0 < bx1 && bx0 < ax1 && ay0 < by1 && by0 < ay1;

function touchesSpikes(map, p) {
  const hw = T.bodyW / 2;
  for (let r = Math.floor(p.y - T.bodyH); r <= Math.floor(p.y - EPS); r++)
    for (let c = Math.floor(p.x - hw); c <= Math.floor(p.x + hw - EPS); c++)
      if (map.spike(c, r) && overlaps(p.x - hw, p.x + hw, p.y - T.bodyH, p.y, c + 0.1, c + 0.9, r + 0.4, r + 1)) return true;
  return false;
}

function hurtPlayer(s, dmg, fromX, ev) {
  const p = s.player;
  p.hp -= dmg; p.inv = T.invuln; s.hitCount++; s.combo = 0; s.comboT = 0;
  if (fromX !== null) { p.vx = Math.sign(p.x - fromX || 1) * T.knockback; p.vy = -6; }
  ev.push('hit');
}

function lineOfSight(map, ax, bx, row) {
  for (let c = Math.floor(Math.min(ax, bx)); c <= Math.floor(Math.max(ax, bx)); c++) if (map.solid(c, row)) return false;
  return true;
}

function stepGuard(map, s, g, dt, ev) {
  const p = s.player, G = T.guard, hw = T.bodyW / 2;
  if (g.dead) { g.deadT += dt; return; }
  const dx = p.x - g.x, dy = p.y - g.y, alive = p.hp > 0;
  const sees = alive && Math.abs(dy) < 1.5 && ((dx * g.face > 0 && Math.abs(dx) < G.sight && lineOfSight(map, g.x, p.x, Math.floor(g.y - 1.2))) || Math.abs(dx) < G.notice);
  if (!g.alert && sees) { g.alert = true; g.state = 'chase'; ev.push('alert'); }
  const ahead = (dir) => { // can walk one step in `dir`? (no wall, no drop)
    const fx = g.x + dir * (hw + 0.15), c = Math.floor(fx), r = Math.floor(g.y + EPS);
    return !map.solid(c, Math.floor(g.y - 0.5)) && !map.solid(c, Math.floor(g.y - 1.5)) && (map.solid(c, r) || map.oneway(c, r));
  };
  g.timer -= dt;
  switch (g.state) {
    case 'patrol': {
      if (g.ground && ((g.face > 0 && g.x > g.x0 + g.range) || (g.face < 0 && g.x < g.x0 - g.range) || !ahead(g.face))) g.face = -g.face;
      g.vx = ahead(g.face) ? g.face * g.speed : 0;
      break;
    }
    case 'chase': {
      if (Math.abs(dx) > 0.05) g.face = Math.sign(dx);
      if (Math.abs(dx) < G.reach * 0.85 && Math.abs(dy) < 1.2 && alive) { g.state = 'windup'; g.timer = G.windup; g.vx = 0; }
      else g.vx = ahead(g.face) ? g.face * g.speed * G.chase : 0;
      break;
    }
    case 'windup': g.vx = 0; if (g.timer <= 0) { g.state = 'strike'; g.timer = G.strike; g.struck = false; } break;
    case 'strike': {
      g.vx = 0;
      const x0 = g.face > 0 ? g.x : g.x - G.reach, x1 = g.face > 0 ? g.x + G.reach : g.x;
      if (!g.struck && p.inv <= 0 && alive && overlaps(x0, x1, g.y - 1.6, g.y - 0.2, p.x - hw, p.x + hw, p.y - T.bodyH, p.y)) { g.struck = true; hurtPlayer(s, 1, g.x, ev); }
      if (g.timer <= 0) { g.state = 'recover'; g.timer = G.recover; }
      break;
    }
    case 'recover': g.vx = 0; if (g.timer <= 0) g.state = 'chase'; break;
    case 'hurt': g.vx *= 0.85; if (g.timer <= 0) g.state = 'chase'; break;
  }
  g.vy = Math.min(T.maxFall, g.vy + T.gravity * dt);
  moveBody(map, g, dt, hw, T.bodyH);
}

const BOSS_HELP = { moveBody, hurtPlayer, overlaps };

function slashHits(s, ev) {
  const p = s.player, M = p.swingM, S = M ? T.mallet : T.slash, hw = T.bodyW / 2;
  if (p.atkT < S.from || p.atkT > S.to) return;
  const x0 = p.face > 0 ? p.x - (M ? 0.3 : 0) : p.x - S.reach, x1 = p.face > 0 ? p.x + S.reach : p.x + (M ? 0.3 : 0);
  if (s.bosses.length) slashBosses(s, [x0, x1, p.y - 1.7, p.y - 0.1], ev, overlaps);
  if (s.brutes.length || (M && s.barrels.length)) swingBarrels(s, [x0, x1, p.y - (M ? 2 : 1.7), p.y + (M ? 0.1 : -0.1)], ev, overlaps, M);
  for (const g of s.guards) {
    if (g.dead || p.hitIds.includes(g.id)) continue;
    if (!overlaps(x0, x1, p.y - 1.7, p.y - 0.1, g.x - hw, g.x + hw, g.y - T.bodyH, g.y)) continue;
    p.hitIds.push(g.id);
    const behind = !g.alert && g.face === Math.sign(g.x - p.x);
    s.combo = s.comboT > 0 ? s.combo + 1 : 1; s.comboT = T.comboWindow;
    if (behind) { g.hp = 0; s.takedowns++; s.score += 300; ev.push('takedown'); }
    else { g.hp -= M ? T.mallet.damage : 1; g.alert = true; g.state = 'hurt'; g.timer = T.guard.hurt; g.vx = p.face * 5; ev.push('strike'); }
    s.score += 50 * s.combo;
    if (g.hp <= 0) { g.dead = true; g.vx = 0; s.kills++; s.score += 100; ev.push('kill'); }
  }
}

/** Advance a state by dt. Mutates `s`; returns the events that happened. */
export function step(map, s, dt, input = {}) {
  const ev = [];
  if (s.outcome) return ev;
  s.t += dt; s.ticks++;
  const p = s.player, hw = T.bodyW / 2;
  const dx = Math.max(-1, Math.min(1, Number.isFinite(input.dx) ? input.dx : 0));
  const jump = !!input.jump || (Number.isFinite(input.dy) && input.dy < -0.5);

  // potions (edge-triggered)
  if (input.heal && !p.prevHeal && p.red > 0 && p.hp < p.maxHp) { p.red--; p.hp = Math.min(p.maxHp, p.hp + T.potionHeal); ev.push('potion'); }
  if (input.mana && !p.prevMana && p.blue > 0 && p.energy < T.energyMax) { p.blue--; p.energy = T.energyMax; ev.push('potion'); }
  p.prevHeal = !!input.heal; p.prevMana = !!input.mana;

  // run / jump (knockback decays instead of being overwritten while invulnerable and airborne)
  const want = dx * T.playerSpeed;
  p.vx = p.inv > T.invuln - 0.25 && !p.ground ? p.vx : want;
  if (Math.abs(dx) > 0.1 && p.atkT < 0) p.face = Math.sign(dx);
  p.coyote = p.ground ? T.coyote : Math.max(0, p.coyote - dt);
  if (jump && p.coyote > 0 && p.vy >= 0) { p.vy = -T.jumpV; p.coyote = 0; p.cut = false; ev.push('jump'); }
  if (!jump && p.vy < 0 && !p.cut) { p.vy *= T.jumpCut; p.cut = true; } // short hop on early release
  p.vy = Math.min(T.maxFall, p.vy + T.gravity * dt);
  p.drop = Number.isFinite(input.dy) && input.dy > 0.5; // hold down to drop through one-way ledges
  moveBody(map, p, dt, hw, T.bodyH, { stepUp: true });
  p.x = Math.max(hw, Math.min(map.W - hw, p.x));
  for (const b of s.bosses) if (!b.dead && b.state !== 'sleep') p.x = Math.max(b.a0 + hw, Math.min(b.a1 - hw, p.x)); // a woken boss locks his arena

  // katana, or the mallet while it lasts (heavier, slower, free, smashes casks)
  p.atkCd = Math.max(0, p.atkCd - dt); p.mallet = Math.max(0, p.mallet - dt);
  if (input.attack && p.atkT < 0 && p.atkCd <= 0 && p.mallet > 0) { p.atkT = 0; p.swingM = true; p.atkCd = T.mallet.cooldown; p.hitIds = []; ev.push('swing'); }
  else if (input.attack && p.atkT < 0 && p.atkCd <= 0 && p.energy >= T.slash.cost) { p.atkT = 0; p.swingM = false; p.atkCd = T.slash.cooldown; p.energy -= T.slash.cost; p.hitIds = []; ev.push('slash'); }
  if (p.atkT >= 0) { p.atkT += dt; slashHits(s, ev); if (p.atkT > (p.swingM ? T.mallet.swing : T.slash.dur)) p.atkT = -1; }
  p.energy = Math.min(T.energyMax, p.energy + T.energyRegen * dt);
  p.inv = Math.max(0, p.inv - dt);
  s.comboT = Math.max(0, s.comboT - dt); if (s.comboT === 0) s.combo = 0;

  // world
  for (const g of s.guards) stepGuard(map, s, g, dt, ev);
  for (const b of s.bosses) stepBoss(map, s, b, dt, ev, BOSS_HELP);
  if (s.waves.length) stepWaves(map, s, dt, ev, BOSS_HELP);
  if (s.brutes.length || s.barrels.length) stepBarrels(map, s, dt, ev, BOSS_HELP);
  const cy = p.y - T.bodyH / 2;
  for (const w of s.wisps) {
    w.y += w.dir * w.speed * dt;
    if (w.y < w.lo) { w.y = 2 * w.lo - w.y; w.dir = 1; } else if (w.y > w.hi) { w.y = 2 * w.hi - w.y; w.dir = -1; }
    if (p.inv <= 0 && p.hp > 0 && Math.abs(w.x - p.x) < T.hitRadius && Math.abs(w.y - cy) < T.hitRadius + 0.45) hurtPlayer(s, 1, w.x, ev);
  }
  for (const k of s.pickups) if (!k.taken && Math.abs(k.x - p.x) < 0.7 && Math.abs(k.y - cy) < 1.2) { k.taken = true; s.score += 25; if (k.kind === 'mallet') { p.mallet = T.mallet.dur; ev.push('mallet'); } else { p[k.kind]++; ev.push('pickup'); } }

  // hazards and checkpoints
  if (touchesSpikes(map, p)) {
    hurtPlayer(s, T.spikeDamage, null, ev);
    if (p.hp > 0) { p.x = p.safe.x; p.y = p.safe.y; p.vx = 0; p.vy = 0; p.atkT = -1; }
  } else if (p.ground) {
    const r = Math.round(p.y), firm = (c) => map.solid(c, r) || map.oneway(c, r);
    if (firm(Math.floor(p.x - hw)) && firm(Math.floor(p.x + hw - EPS))) p.safe = { x: p.x, y: p.y };
  }

  if (p.hp <= 0) { p.hp = 0; s.outcome = { win: false, reason: 'dead' }; ev.push('lose'); }
  else if (p.y > map.H + 1) { s.outcome = { win: false, reason: 'fell' }; ev.push('lose'); }
  else if (s.bosses.every((b) => b.dead) && Math.abs(map.goal.x - p.x) < T.goalRadius && Math.abs(map.goal.y - cy) < 1.1) {
    s.outcome = { win: true, reason: 'goal' };
    s.score = Math.max(0, Math.round(s.score + 1000 + p.hp * 100 - s.t * 5)); ev.push('win');
  }
  return ev;
}

// ---- navigation field: Dijkstra over open cells from the exit (ignores gravity; the bot's progress measure) -----------------
function buildNav(map) {
  const { W, H } = map, D = new Float64Array(W * H).fill(Infinity), open = (c, r) => !map.solid(c, r);
  const gc = Math.min(W - 1, Math.max(0, Math.floor(map.goal.x))), gr = Math.min(H - 1, Math.max(0, Math.floor(map.goal.y)));
  const heap = [[0, gc, gr]]; D[gr * W + gc] = 0;
  while (heap.length) {
    let bi = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[bi][0]) bi = i; // small grids: linear pop is fine
    const [d, c, r] = heap[bi]; heap[bi] = heap[heap.length - 1]; heap.pop();
    if (d > D[r * W + c]) continue;
    for (const [dc, dr, k] of [[1, 0, 1], [-1, 0, 1], [0, 1, 0.25], [0, -1, 0.25]]) { // vertical is cheap: a jump arc must not look like lost progress
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= W || nr >= H || !open(nc, nr)) continue;
      const nd = d + k + (map.spike(nc, nr) ? 40 : 0);
      if (nd < D[nr * W + nc]) { D[nr * W + nc] = nd; heap.push([nd, nc, nr]); }
    }
  }
  const at = (c, r) => (c >= 0 && r >= 0 && c < W && r < H ? D[r * W + c] : Infinity);
  return (x, y) => {
    const c = Math.floor(x);
    let r = Math.floor(y - 0.5), up = 0;
    while (up < 3 && !Number.isFinite(at(c, r))) { r--; up++; } // sampled inside a stair/wall: use the open cell above it
    const v = at(c, r) + up;
    if (!Number.isFinite(v)) return 1e4;
    const f = x - (c + 0.5), nc = f > 0 ? c + 1 : c - 1;
    const n = at(nc, r);
    return Number.isFinite(n) ? v + Math.abs(f) * (n - v) : v;
  };
}

function snapshot(s, map) {
  const p = s.player;
  return {
    t: s.t, world: { w: map.W, h: map.H }, goal: { ...map.goal }, outcome: s.outcome, score: s.score,
    combo: s.combo, comboT: s.comboT, kills: s.kills, takedowns: s.takedowns,
    player: { x: p.x, y: p.y, vx: p.vx, vy: p.vy, hp: p.hp, maxHp: p.maxHp, energy: p.energy, face: p.face, ground: p.ground,
      mode: p.ground ? 'ground' : 'air', atk: p.atkT, inv: p.inv, red: p.red, blue: p.blue, mallet: p.mallet, swingM: p.swingM,
      crouch: !!p.drop && p.ground && Math.abs(p.vx) < 0.1 }, // visual only: Down held while standing
    enemies: [
      ...s.guards.map((g) => ({ kind: 'guard', id: g.id, x: g.x, y: g.y, face: g.face, hp: g.hp, maxHp: g.maxHp, state: g.state, timer: g.timer, alert: g.alert, dead: g.dead, deadT: g.deadT, vx: g.vx })),
      ...s.wisps.map((w) => ({ kind: 'wisp', x: w.x, y: w.y })),
      ...s.bosses.map((b) => ({ kind: 'boss', id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, face: b.face, hp: b.hp, maxHp: b.maxHp, state: b.state,
        move: b.move, timer: b.timer, phase: b.phase, flash: b.flash, ground: b.ground, dead: b.dead, deadT: b.deadT, a0: b.a0, a1: b.a1 })),
      ...s.brutes.map((b) => ({ kind: 'brute', id: b.id, x: b.x, y: b.y, face: b.face, hp: b.hp, maxHp: b.maxHp, state: b.state, timer: b.timer,
        flash: b.flash, dead: b.dead, deadT: b.deadT })),
    ],
    waves: s.waves.map((w) => ({ x: w.x, y: w.y, dir: w.dir })),
    barrels: s.barrels.map((c) => ({ id: c.id, x: c.x, y: c.y, vx: c.dir * c.speed, ground: c.ground, rot: c.rot })), smashed: s.smashed,
    sealed: s.bosses.some((b) => !b.dead),
    pickups: s.pickups.filter((k) => !k.taken).map((k) => ({ kind: k.kind, x: k.x, y: k.y })),
  };
}

function wrap(s, map, nav, bus) {
  return {
    map, nav,
    update(dt, input) { for (const type of step(map, s, dt, input)) bus?.emit(type, { t: s.t, hp: s.player.hp }); },
    snapshot: () => snapshot(s, map),
    clone: () => wrap(structuredClone(s), map, nav, null), // events off: the bot's lookahead must not fire sounds
    get t() { return s.t; }, get score() { return s.score; }, get outcome() { return s.outcome; }, get ticks() { return s.ticks; },
  };
}

export function createGame({ seed = 1, level = DEFAULT_LEVEL, bus = null } = {}) {
  const map = parseLevel(level);
  return wrap(initState(level, map, seed), map, buildNav(map), bus);
}
