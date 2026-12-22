// HUD text for the final boss: his health bar appears from his roar until he falls, and the final stage ends on THE END.
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawHud } from '../../src/render/hud.js';
import { createGame } from '../../src/sim/game.js';
import { LEVEL05 } from '../../src/levels/level05.js';
import { LEVEL04 } from '../../src/levels/level04.js';

function stubCtx() { // records fillText; every other canvas call is a no-op
  const texts = [];
  const ctx = new Proxy({}, { get: (o, k) => (k === 'texts' ? texts : k === 'fillText' ? (t) => texts.push(String(t)) : k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  return ctx;
}
const hud = (level, edit = (s) => s) => {
  const g = createGame({ level }), s = edit(structuredClone(g.snapshot())), ctx = stubCtx();
  drawHud(ctx, { W: 960, H: 540, s, map: g.map, time: 0, title: level.title });
  return ctx.texts.join('|');
};
const boss = (s) => s.enemies.find((e) => e.kind === 'boss');

test('boss bar: hidden while he sleeps, shown once he wakes, gone after he falls', () => {
  assert.ok(!hud(LEVEL05).includes('IRON ONI'));
  assert.ok(hud(LEVEL05, (s) => { boss(s).state = 'stalk'; return s; }).includes('THE IRON ONI'));
  assert.ok(!hud(LEVEL05, (s) => { Object.assign(boss(s), { state: 'dead', dead: true, deadT: 2 }); return s; }).includes('IRON ONI'));
});

test('winning the final stage shows THE END; other stages show STAGE CLEAR', () => {
  const win = (s) => { s.outcome = { win: true, reason: 'goal' }; return s; };
  const end = hud(LEVEL05, win);
  assert.ok(end.includes('THE END') && end.includes('R: play again') && !end.includes('STAGE CLEAR'), end);
  assert.ok(hud(LEVEL04, win).includes('STAGE CLEAR'));
  assert.ok(hud(LEVEL05, (s) => { s.outcome = { win: false, reason: 'dead' }; return s; }).includes('the Iron Oni stands unbroken'));
});
