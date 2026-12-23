// Reference bot for the platformer: deterministic look-ahead over composite inputs. decide(g) -> {dx, dy, jump, attack, heal, mana}.
// Every candidate plan is scored on a CLONED game after `horizon` ticks: hold the candidate for the first third, then follow
// policy() (run downhill on the nav field, jump walls and gaps, slash guards in reach). Progress on game.nav is part of the score,
// so the bot never parks at an equilibrium (docs/BOTPLAY.md).
// skill 0 = novice: run at the exit, jump only at walls, never fight (falls in pits, eats guard strikes).
// 0 < skill < 1 is humanised: with probability 1 - skill a decision is the novice one (seeded, deterministic).
import { DT, TUNING as T } from '../core/defs.js';

const near = (v) => Math.round(v * 1e6) / 1e6;

function navOf(g, x, y) { return g.nav ? g.nav(x, y) : Math.abs(g.snapshot().goal.x - x); }

/** Novice: straight at the exit, jumping only when a wall is in the way. */
function novice(g) {
  const s = g.snapshot(), p = s.player, dir = Math.sign(s.goal.x - p.x) || 1;
  return { dx: dir, dy: 0, jump: wallAhead(g, p, dir) || (p.vy < 0 && !p.ground), attack: false, heal: false, mana: false };
}

function wallAhead(g, p, dir) {
  const m = g.map; if (!m) return false;
  const c = Math.floor(p.x + dir * (T.bodyW / 2 + 0.3));
  return m.solid(c, Math.floor(p.y - 1.5)) || (m.solid(c, Math.floor(p.y - 0.5)) && m.solid(c, Math.floor(p.y - 1.5)));
}
function gapAhead(g, p, dir) {
  const m = g.map; if (!m) return false;
  const r = Math.round(p.y), firm = (c) => m.solid(c, r) || m.oneway(c, r);
  const c1 = Math.floor(p.x + dir * 0.9);
  return !firm(c1) && !m.solid(c1, r - 1);
}

/** A 1-tile step (solid, with headroom above) within 2 tiles of Neo's feet: -1 or 1 toward it, else 0. Steps are how towers are climbed. */
function stepNear(g, p) {
  const m = g.map; if (!m) return 0;
  const r = Math.round(p.y), c0 = Math.floor(p.x);
  for (const d of [1, -1, 2, -2]) { const c = c0 + d; if (m.solid(c, r - 1) && !m.solid(c, r - 2) && !m.solid(c, r - 3)) return Math.sign(d); }
  return 0;
}

/** Competent default policy: used for the tail of every plan and as the tie-winning first candidate. */
export function policy(g) {
  const s = g.snapshot(), p = s.player;
  const left = navOf(g, p.x - 0.6, p.y), right = navOf(g, p.x + 0.6, p.y);
  let dir = left < right - 0.01 ? -1 : right < left - 0.01 ? 1 : Math.sign(s.goal.x - p.x) || 1;
  let attack = false, threat = false, dodge = false;
  const boss = s.enemies.find((e) => e.kind === 'boss' && !e.dead && p.x > e.a0 - 1 && p.x < e.a1 + 1);
  if (boss) { // fight the boss instead of walking to the sealed gate: close in, slash, hop over his dash and the shockwaves
    const bx = boss.x - p.x, ad = Math.abs(bx);
    dir = ad > 1.3 ? Math.sign(bx) : 0;
    if (ad < T.slash.reach + 0.5 && boss.state !== 'sleep') { if (dir === 0 && Math.sign(bx) !== p.face) dir = Math.sign(bx) * 0.2; attack = Math.sign(bx) === p.face; threat = true; }
    if (boss.state === 'dash' && Math.sign(-bx) === boss.face && ad < 4.5) dodge = true;
    for (const w of s.waves ?? []) if (Math.sign(p.x - w.x) === w.dir && Math.abs(p.x - w.x) < 2.2) dodge = true;
  }
  for (const c of s.barrels ?? []) { // a cask rolling at Neo on his floor: smash it with the mallet, else hop it
    const dx = c.x - p.x;
    if (!c.ground || Math.abs(c.y - p.y) > 0.3 || Math.abs(dx) > 2.4 || (Math.sign(dx) === Math.sign(c.vx) && Math.abs(dx) > 0.6)) continue;
    if (p.mallet > 0) { threat = true; if (Math.sign(dx) === p.face) attack = true; else if (Math.abs(dx) > 0.8) dir = Math.sign(dx) * 0.2; }
    else if (Math.abs(dx) < 1.9) dodge = true;
  }
  for (const e of s.enemies) {
    if ((e.kind !== 'guard' && e.kind !== 'brute') || e.dead) continue;
    const dx = e.x - p.x;
    if (Math.abs(e.y - p.y) < 1.3 && Math.abs(dx) < T.slash.reach + 0.2) { threat = true; if (Math.sign(dx) === p.face || Math.abs(dx) < 0.3) attack = true; }
  }
  let climb = p.ground && !!g.map && !g.map.solid(Math.floor(p.x), Math.floor(p.y - 2.5)) && navOf(g, p.x, p.y - 2) < navOf(g, p.x, p.y) - 0.25; // the route goes up from here (rows cost 0.25 on the nav field): hop onto the ledge above
  if (climb && !dodge) { const st = stepNear(g, p); if (st) { dir = st; climb = false; } } // ...from the 1-tile step beside us, if there is one
  const jump = (p.ground && (dodge || climb || (dir !== 0 && (wallAhead(g, p, dir) || gapAhead(g, p, dir))))) || (p.vy < 0 && !p.ground);
  return { dx: dir, dy: 0, jump, attack, heal: p.hp <= 2 && p.red > 0, mana: threat && !(p.mallet > 0) && p.energy < T.slash.cost * 2 && p.blue > 0 };
}

const bossHp = (s) => s.enemies.reduce((n, e) => n + (e.kind === 'boss' ? e.hp : 0), 0);

export function createBot({ skill = 1, seed = 1 } = {}) {
  let s = (seed | 0) || 1; // tiny LCG, independent of the game's rng
  const rand = () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; };
  const horizon = skill <= 0 ? 0 : Math.round(18 * Math.min(skill, 4) ** 0.8) + 12;
  const CANDS = [];
  for (const dx of [1, -1, 0]) for (const jump of [false, true]) for (const attack of [false, true]) CANDS.push({ dx, dy: 0, jump, attack });
  let hold = null; // [input, ticksLeft]

  function score(g, first, ticks) {
    const sim = g.clone(), s0 = sim.snapshot(), hp0 = s0.player.hp, k0 = s0.kills, bh0 = bossHp(s0);
    for (let i = 0; i < ticks && !sim.outcome; i++) {
      const pol = policy(sim);
      sim.update(DT, i < ticks / 3 ? { ...first, heal: pol.heal, mana: pol.mana } : pol);
    }
    if (sim.outcome?.win) return 1e6 - sim.t;
    if (sim.outcome) return -1e6;
    const a = sim.snapshot();
    return -(hp0 - a.player.hp) * 1000 + (a.kills - k0) * 20 + (bh0 - bossHp(a)) * 200 - navOf(sim, a.player.x, a.player.y);
  }

  return {
    skill,
    decide(g) {
      if (horizon === 0 || (skill < 1 && rand() > skill)) { hold = null; return novice(g); }
      if (hold && hold[1] > 0) { hold[1]--; return hold[0]; }
      const pol = policy(g);
      let best = pol, bestScore = near(score(g, pol, horizon));
      for (const c of CANDS) {
        const v = near(score(g, c, horizon));
        if (v > bestScore) { bestScore = v; best = { ...c, heal: pol.heal, mana: pol.mana }; }
      }
      hold = [best, 3];
      return best;
    },
  };
}
