// The barrel tower (docs/plans/barrel-tower.md): the Cask Brute, the casks he rolls, and the mallet that smashes them.
// Pure plain-data state, stepped by src/sim/game.js, which passes in its tile mover and damage helpers (`h`).
// Entity: {kind: 'brute', x, y, hp, speed (cask speed), every (seconds between throws), dir (-1 throws left), wake (tiles)}.
// Brute states: idle (asleep) -> rest -> lift (the telegraph: a cask held overhead) -> throw -> rest ... -> dead.
// A cask rolls along its floor, falls off the end, reverses when it lands, and breaks on a wall or when its time runs out.
import { TUNING as T } from '../core/defs.js';

const K = T.brute, C = T.cask, M = T.mallet;

/** A brute from its level entity; `id` is its index among the brutes. */
export function makeBrute(e, id) {
  const hp = e.hp ?? K.hp;
  return { id, x: e.x, y: e.y, face: e.dir ?? -1, hp, maxHp: hp, speed: e.speed ?? C.speed, every: e.every ?? K.every, wake: e.wake ?? K.wake,
    state: 'idle', timer: 0, flash: 0, dead: false, deadT: 0 };
}

export const bruteBox = (b) => [b.x - K.w / 2, b.x + K.w / 2, b.y - K.h, b.y];

/** Advance the brutes and casks by dt. `h` = {moveBody, hurtPlayer, overlaps}. */
export function stepBarrels(map, s, dt, ev, h) {
  const p = s.player;
  for (const b of s.brutes) {
    b.flash = Math.max(0, b.flash - dt);
    if (b.dead) { b.deadT += dt; continue; }
    b.timer -= dt;
    if (b.state === 'idle') { if (p.hp > 0 && Math.abs(p.x - b.x) < b.wake) { b.state = 'rest'; b.timer = K.first; } continue; }
    if (b.state === 'rest' && b.timer <= 0 && s.barrels.length < C.max) { b.state = 'lift'; b.timer = K.lift; }
    else if (b.state === 'lift' && b.timer <= 0) {
      s.barrels.push({ x: b.x + b.face * 0.7, y: b.y, vx: b.face * b.speed, vy: 0, dir: b.face, speed: b.speed, ground: true, air: 0,
        rot: 0, life: C.life, vaulted: false, id: s.caskId++ });
      ev.push('throw');
      b.state = 'rest'; b.timer = Math.max(0.4, b.every - K.lift);
    }
  }
  const hw = T.bodyW / 2;
  for (const c of s.barrels) {
    c.life -= dt;
    const wasGround = c.ground;
    c.vx = c.dir * c.speed * (c.ground ? 1 : C.airDrift);
    c.vy = Math.min(T.maxFall, c.vy + T.gravity * dt);
    h.moveBody(map, c, dt, C.r, 2 * C.r);
    if (!c.ground) c.air += dt;
    else { if (!wasGround && c.air > C.turnFall) c.dir = -c.dir; c.air = 0; } // landed from a real fall (not a 1-row step-off): roll back the other way
    if (c.vx === 0 && c.ground) c.dead = true; // rolled into a wall
    c.rot += (c.dir * c.speed * dt) / C.r;
    if (c.life <= 0 || c.y > map.H + 1) c.dead = true;
    if (c.dead) continue;
    if (p.hp > 0 && h.overlaps(p.x - hw, p.x + hw, p.y - T.bodyH, p.y, c.x - C.r * 0.8, c.x + C.r * 0.8, c.y - 2 * C.r * 0.85, c.y)) {
      if (p.inv <= 0) h.hurtPlayer(s, 1, c.x, ev);
    } else if (!c.vaulted && !p.ground && p.y < c.y - 2 * C.r && p.y > c.y - 3.2 && Math.abs(p.x - c.x) < 0.45) {
      c.vaulted = true; s.score += C.vault; ev.push('vault'); // a clean jump over a cask
    }
  }
  if (s.barrels.some((c) => c.dead)) s.barrels = s.barrels.filter((c) => !c.dead);
}

/** The attack box hit brutes (katana: 1, mallet: 2) and, for the mallet only, casks. */
export function swingBarrels(s, box, ev, overlaps, mallet) {
  const p = s.player;
  for (const b of s.brutes) {
    const key = 'k' + b.id;
    if (b.dead || p.hitIds.includes(key)) continue;
    const [x0, x1, y0, y1] = bruteBox(b);
    if (!overlaps(box[0], box[1], box[2], box[3], x0, x1, y0, y1)) continue;
    p.hitIds.push(key);
    if (b.state === 'idle') b.state = 'rest';
    b.hp -= mallet ? M.damage : 1; b.flash = 0.15;
    if (b.state === 'lift') { b.state = 'rest'; b.timer = b.every * 0.6; } // a hit knocks the cask out of his hands
    s.combo = s.comboT > 0 ? s.combo + 1 : 1; s.comboT = T.comboWindow; s.score += 60 * s.combo;
    ev.push('strike');
    if (b.hp <= 0) { b.hp = 0; b.dead = true; b.state = 'dead'; s.kills++; s.score += K.score; ev.push('kill'); }
  }
  if (!mallet) return;
  for (const c of s.barrels) {
    if (c.dead || !overlaps(box[0], box[1], box[2], box[3], c.x - C.r, c.x + C.r, c.y - 2 * C.r, c.y)) continue;
    c.dead = true; s.smashed++;
    s.combo = s.comboT > 0 ? s.combo + 1 : 1; s.comboT = T.comboWindow; s.score += C.smash;
    ev.push('smash');
  }
  if (s.barrels.some((c) => c.dead)) s.barrels = s.barrels.filter((c) => !c.dead);
}
