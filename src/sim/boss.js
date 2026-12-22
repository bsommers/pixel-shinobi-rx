// The Iron Oni, the final boss (docs/plans/final-boss.md). Pure plain-data state, stepped by src/sim/game.js, which passes in its
// tile mover and damage helpers (`h`). Entity: {kind: 'boss', x, y, hp, speed, arena: [dx0, dx1]} with the arena given RELATIVE to x,
// so the size transform (which shifts x per copy) keeps each arena with its boss.
// States: sleep -> roar -> stalk -> windup(move) -> cut | spin | dash | leap -> recover | stagger -> stalk ... -> dead.
// Three hits in a row outside a stagger trigger the spin, a fast counter on both sides.
// Once he wakes, game.js keeps Neo inside [a0, a1] until he falls (the arena locks). Phase 2 (hp <= 2/3) adds the leap; phase 3 (hp <= 1/3) is faster and wakes two arena wisps.
import { TUNING as T } from '../core/defs.js';

const B = T.boss;

/** A boss from its level entity; `id` is its index among the bosses. */
export function makeBoss(e, id, seed) {
  const [d0, d1] = Array.isArray(e.arena) ? e.arena : [-12, 12];
  const hp = e.hp ?? 12;
  return { id, x: e.x, y: e.y, vx: 0, vy: 0, face: -1, hp, maxHp: hp, speed: e.speed ?? 2.6, a0: e.x + d0, a1: e.x + d1,
    state: 'sleep', move: null, hits: 0, timer: 0, phase: 1, flash: 0, struck: false, ground: false, air: false, dead: false, deadT: 0,
    rs: ((seed | 0) * 7919 + id * 104729) | 0 || 1 };
}

const rand = (b) => { b.rs = (Math.imul(b.rs, 1664525) + 1013904223) | 0; return (b.rs >>> 0) / 4294967296; }; // LCG kept in the state (cloneable)
const stalkTime = (b) => B.stalk[0] + rand(b) * (B.stalk[1] - B.stalk[0]);

/** The box the boss hurts with during a dash (low) or is hit on (full height): [x0, x1, y0, y1]. */
export function bossBox(b) {
  const hw = B.w / 2, h = b.state === 'dash' ? B.dashH : B.h;
  return [b.x - hw, b.x + hw, b.y - h, b.y];
}

function setPhase(s, b, ev) {
  const ph = b.hp <= b.maxHp / 3 ? 3 : b.hp <= (2 * b.maxHp) / 3 ? 2 : 1;
  if (ph === 3 && b.phase < 3) { // two wisps wake over the arena
    const span = b.a1 - b.a0;
    for (const f of [0.3, 0.7]) s.wisps.push({ x: b.a0 + span * f, y: b.y - 3, lo: b.y - 4, hi: b.y - 1.2, dir: f < 0.5 ? 1 : -1, speed: 2.4, boss: b.id });
    ev.push('roar');
  }
  b.phase = ph;
}

/** Advance one boss by dt. `h` = {moveBody(map, body, dt, hw, h), hurtPlayer(s, dmg, fromX, ev), overlaps(...8)}. */
export function stepBoss(map, s, b, dt, ev, h) {
  if (b.dead) { b.deadT += dt; return; }
  const p = s.player, phw = T.bodyW / 2, hw = B.w / 2, alive = p.hp > 0;
  const tm = b.phase === 3 ? B.fast : 1, spd = b.speed * (b.phase === 3 ? B.fastSpeed : 1);
  const dx = p.x - b.x, near = Math.abs(p.y - b.y) < 2.5;
  b.flash = Math.max(0, b.flash - dt);
  b.timer -= dt;
  const windup = (move, t) => { b.state = 'windup'; b.move = move; b.timer = t * tm; b.vx = 0; b.face = Math.sign(dx) || b.face; };
  switch (b.state) {
    case 'sleep':
      b.vx = 0;
      if (alive && p.x > b.a0 + B.wake && p.x < b.a1 && near) { b.state = 'roar'; b.timer = B.roar; b.face = Math.sign(dx) || -1; ev.push('roar'); }
      break;
    case 'roar': b.vx = 0; if (b.timer <= 0) { b.state = 'stalk'; b.timer = stalkTime(b); } break;
    case 'stalk': {
      b.face = Math.sign(dx) || b.face;
      if (alive && Math.abs(dx) < B.cutReach * 0.9 && near && b.timer < stalkTime(b) * 0.6) { windup(b.phase > 1 && rand(b) < 0.35 ? 'leap' : 'cut', B.cutWindup); break; }
      b.vx = b.face * spd;
      if (b.timer <= 0 && alive) windup(b.phase > 1 && rand(b) < 0.5 ? 'leap' : Math.abs(dx) < 3 ? 'cut' : 'dash', B.windup);
      break;
    }
    case 'windup':
      b.vx = 0;
      if (b.timer > 0) break;
      b.struck = false;
      b.hits = 0;
      if (b.move === 'cut' || b.move === 'spin') { b.state = b.move; b.timer = B.cutStrike; }
      else if (b.move === 'dash') { b.state = 'dash'; b.timer = B.dashMax; }
      else { // leap: land where Neo stands now
        const air = (2 * B.leapV) / T.gravity;
        b.state = 'leap'; b.vy = -B.leapV; b.vx = Math.max(-12, Math.min(12, dx / air)); b.ground = false; b.air = true;
      }
      break;
    case 'cut': case 'spin': { // spin: the counter after a flurry, both sides at once but low enough to jump
      b.vx = 0;
      const spin = b.state === 'spin', x0 = spin || b.face < 0 ? b.x - B.cutReach : b.x, x1 = spin || b.face > 0 ? b.x + B.cutReach : b.x;
      if (!b.struck && p.inv <= 0 && alive && h.overlaps(x0, x1, b.y - (spin ? B.spinH : 2.2), b.y - 0.1, p.x - phw, p.x + phw, p.y - T.bodyH, p.y)) { b.struck = true; h.hurtPlayer(s, 1, b.x, ev); }
      if (b.timer <= 0) { b.state = 'recover'; b.timer = B.cutRecover * tm; }
      break;
    }
    case 'dash': b.vx = b.face * B.dashSpeed * (b.phase === 3 ? 1.15 : 1); break;
    case 'leap': break; // ballistic; landing is handled after the move
    case 'recover': case 'stagger': b.vx = 0; if (b.timer <= 0) { b.state = 'stalk'; b.timer = stalkTime(b); } break;
  }

  const wasDash = b.state === 'dash', vx0 = b.vx;
  b.vy = Math.min(T.maxFall, b.vy + T.gravity * dt);
  h.moveBody(map, b, dt, hw, B.h);
  const lo = b.a0 + hw, hi = b.a1 - hw;
  const atWall = b.x <= lo || b.x >= hi || (wasDash && vx0 !== 0 && b.vx === 0);
  b.x = Math.max(lo, Math.min(hi, b.x));

  if (b.state === 'dash') {
    const [x0, x1, y0, y1] = bossBox(b);
    if (!b.struck && p.inv <= 0 && alive && h.overlaps(x0, x1, y0, y1, p.x - phw, p.x + phw, p.y - T.bodyH, p.y)) { b.struck = true; h.hurtPlayer(s, 1, b.x, ev); }
    if (atWall || b.timer <= 0) { b.state = 'stagger'; b.timer = B.stagger; b.vx = 0; ev.push('slam'); }
  } else if (b.state === 'leap' && b.ground) { // landed: a shockwave runs out both ways along the floor
    b.air = false; b.vx = 0; b.state = 'recover'; b.timer = B.recover * tm; ev.push('slam');
    for (const dir of [-1, 1]) s.waves.push({ x: b.x + dir * hw, y: b.y, dir, a0: b.a0, a1: b.a1 });
    const [x0, x1, y0, y1] = bossBox(b);
    if (p.inv <= 0 && alive && h.overlaps(x0, x1, y0, y1, p.x - phw, p.x + phw, p.y - T.bodyH, p.y)) h.hurtPlayer(s, 1, b.x, ev);
  }
}

/** Move the shockwaves; one that leaves its arena, meets a wall or runs off its floor is gone. */
export function stepWaves(map, s, dt, ev, h) {
  const p = s.player, phw = T.bodyW / 2;
  s.waves = s.waves.filter((w) => {
    w.x += w.dir * B.waveSpeed * dt;
    const c = Math.floor(w.x), r = Math.round(w.y);
    if (w.x < w.a0 || w.x > w.a1 || map.solid(c, r - 1) || !(map.solid(c, r) || map.oneway(c, r))) return false;
    if (p.inv <= 0 && p.hp > 0 && Math.abs(p.x - w.x) < phw + 0.3 && p.y > w.y - B.waveH && p.y <= w.y + 0.05) h.hurtPlayer(s, 1, w.x - w.dir, ev);
    return true;
  });
}

/** A katana slash box [x0, x1, y0, y1] against every boss. Returns how many it hit. */
export function slashBosses(s, box, ev, overlaps) {
  const p = s.player;
  let n = 0;
  for (const b of s.bosses) {
    const key = 'b' + b.id;
    if (b.dead || p.hitIds.includes(key)) continue;
    const [x0, x1, y0, y1] = bossBox(b);
    if (!overlaps(box[0], box[1], box[2], box[3], x0, x1, y0, y1)) continue;
    p.hitIds.push(key); n++;
    if (b.state === 'sleep') { b.state = 'roar'; b.timer = B.roar; b.face = Math.sign(p.x - b.x) || -1; ev.push('roar'); }
    const staggered = b.state === 'stagger';
    b.hp -= staggered ? 2 : 1; b.flash = 0.15;
    b.hits = staggered ? 0 : (b.hits ?? 0) + 1;
    s.combo = s.comboT > 0 ? s.combo + 1 : 1; s.comboT = T.comboWindow; s.score += 80 * s.combo;
    ev.push('bosshit');
    if (b.hp <= 0) {
      b.hp = 0; b.dead = true; b.state = 'dead'; b.vx = 0; s.kills++; s.score += B.score; ev.push('bossdown');
      s.waves = []; s.wisps = s.wisps.filter((w) => w.boss !== b.id);
    } else {
      setPhase(s, b, ev);
      if (b.hits >= B.flurry && ['stalk', 'recover', 'roar'].includes(b.state)) { // too many free hits: he spins out of it
        b.state = 'windup'; b.move = 'spin'; b.timer = B.spinWindup; b.vx = 0; b.hits = 0;
      }
    }
  }
  return n;
}
