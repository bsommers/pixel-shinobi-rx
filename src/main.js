// Entry point: menu -> Pixel Shinobi Rx sim (src/sim) drawn by src/render on the canvas (see ARCHITECTURE.md).
// Smoke convention (docs/BOTPLAY.md): `?autostart=1[&seed=N][&bot=1][&diff=hard][&size=2][&level=level02]` skips the menu and starts at once, and every
// running game is published as `window.__game` = { t, ticks, outcome, seed, snapshot() } so tools/smoke_web.sh can assert the sim advanced.
// menu:begin
import { createStartMenu, DEFAULT_OPTIONS } from './ui/startmenu.js';
import { DIFFICULTIES } from './levels/difficulty.js';
// menu:end
import { loadSettings, saveSettings } from './core/settings.js';
import { createBus } from './core/events.js';
import { DT } from './core/defs.js';
import { createTouch } from './ui/touch.js';
import { createGame, DEFAULT_LEVEL } from './sim/game.js';
import { levelById, nextLevel } from './levels/index.js';
import { createBot } from './sim/autopilot.js';
import { createRenderer } from './render/draw.js';
import { loadHudFont } from './render/hud-font.js';
import { applyDifficulty } from './levels/difficulty.js';
import { applySize } from './levels/size.js';
import { createAudio } from './audio/player.js';

const c = document.getElementById('game'), g2 = c.getContext('2d');
const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const autostart = params.get('autostart') === '1';
const seedParam = Number(params.get('seed'));

let settings = loadSettings();
let current = levelById(params.get('level')) ?? DEFAULT_LEVEL; // ?level=level02 jumps straight to a stage; winning offers the next one
let game = null, bot = null, seed = 1, started = false, acc = 0, last = 0, title = current.title, hurtFlash = 0, jumpHold = 0;
let menu = null; // start/pause menu handle (see docs/MENU.md); stays null without a menu
const keys = new Set();
// touch: left half = move stick, right half held = slash; buttons are one-shot taps
const touch = createTouch(c, { buttons: [{ id: 'jump', label: 'JUMP' }, { id: 'atk', label: 'SLASH' }, { id: 'red', label: 'HP' }, { id: 'blue', label: 'EN' }] });
const bus = createBus();
const gfxParam = params.get('gfx'); // ?gfx=32bit|16bit overrides the saved setting (screenshots, smoke)
const renderer = createRenderer(c, { neoArt: () => gfxParam ?? settings.gfx });
loadHudFont(); // HUD pixel font: canvas text switches to it once loaded (it redraws every frame)
bus.on('hit', () => { hurtFlash = 1; });
const audio = createAudio({ getSettings: () => settings });
audio.attach(bus);
addEventListener('pointerdown', () => audio.unlock()); // WebAudio may only start inside a user gesture

function publish(gm, sd) {
  // Getters, not a snapshot copy: smoke reads live values. Never put the DOM or functions with side effects on this object.
  const handle = { seed: sd, snapshot: () => gm.snapshot() };
  for (const k of ['t', 'ticks', 'outcome']) Object.defineProperty(handle, k, { get: () => gm[k], enumerable: true });
  window.__game = handle;
}

function startGame(opts = {}) {
  seed = Number.isFinite(opts.seed) && opts.seed > 0 ? opts.seed : (Date.now() % 100000) + 1;
  if (opts.level) current = opts.level;
  const level = applyDifficulty(applySize(current, opts.size ?? settings.size), opts.diff ?? settings.difficulty);
  game = createGame({ seed, level, bus }); title = level.title ?? title; renderer.reset();
  bot = opts.bot ? createBot({ skill: 1, seed }) : null;
  acc = 0; started = true;
  publish(game, seed);
}

const any = (...ks) => ks.some((k) => keys.has(k));

function input() {
  if (bot) return bot.decide(game);
  const t = touch.sample(); // touch overrides the keyboard while a finger is on the stick
  if (t.pressed.jump) jumpHold = 0.28; // a tap = a full jump
  const dx = t.active ? t.dx : (any('ArrowRight', 'd', 'D') ? 1 : 0) - (any('ArrowLeft', 'a', 'A') ? 1 : 0);
  const dy = t.active ? t.dy : (any('ArrowDown', 's', 'S') ? 1 : 0);
  return {
    dx, dy,
    jump: any(' ', 'ArrowUp', 'w', 'W', 'k', 'K') || jumpHold > 0,
    attack: any('j', 'J', 'x', 'X') || t.hold || !!t.pressed.atk,
    heal: any('q', 'Q', '1') || !!t.pressed.red,
    mana: any('e', 'E', '2') || !!t.pressed.blue,
  };
}

function draw(dt) {
  renderer.draw(game, dt, { title, hurtFlash, hasNext: !!nextLevel(current) });
  if (!game) { g2.fillStyle = '#F59E2D'; g2.font = 'bold 32px monospace'; g2.fillText('Pixel Shinobi Rx', 40, 80); }
}

function frame(now) {
  if (game && !(menu && menu.isOpen) && !game.outcome) { // the menu doubles as pause
    acc = Math.min(acc + (now - last) / 1000, 0.25); // clamp: a background tab must not fast-forward the sim
    while (acc >= DT && !game.outcome) { game.update(DT, input()); acc -= DT; jumpHold = Math.max(0, jumpHold - DT); }
  }
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  hurtFlash = Math.max(0, hurtFlash - dt * 3);
  audio.setState(!game ? 'menu' : game.outcome ? 'over' : 'play', game?.map.music ?? game?.map.biome); // each biome has its own theme (src/audio/sounds.js BIOME_MUSIC); a level's `music` overrides it
  last = now; draw(dt);
  requestAnimationFrame(frame);
}

addEventListener('keydown', (e) => {
  keys.add(e.key); audio.unlock();
  if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault?.(); // no page scroll while playing
// menu:begin
  if (menu && e.key === 'Escape' && menu.handleKey(e)) e.preventDefault(); // Esc: pause / back / resume (ignored on the title screen)
  else if (menu && (e.key === 'p' || e.key === 'P')) menu.toggle();
// menu:end
  if ((e.key === 'r' || e.key === 'R') && started) startGame({ seed });
  else if (e.key === 'Enter') goNext();
});
// After a win the banner offers the next stage (Enter or a tap on the canvas); R replays the current one.
function goNext() {
  const next = game?.outcome?.win && !(menu && menu.isOpen) ? nextLevel(current) : null;
  if (next) startGame({ seed, level: next, bot: !!bot });
}
addEventListener('pointerdown', goNext);
addEventListener('keyup', (e) => keys.delete(e.key));

if (autostart) {
  startGame({ seed: seedParam, bot: params.get('bot') === '1', diff: params.get('diff') ?? undefined, size: params.get('size') ? Number(params.get('size')) : undefined });
} else {
// menu:begin
  menu = createStartMenu({
    title: 'Pixel Shinobi Rx',
    tagline: 'a shinobi in the stone ruins',
    // logo: 'assets/logo.png', levels: ['a','b'], titles: { a: 'First' }, items: ['resume','play','options','quit'], onExit: () => window.close(),
    controls: [['A D / Arrows', 'Run'], ['Space / W / Up / K', 'Jump (hold for height)'], ['J / X', 'Katana slash (costs energy)'],
      ['S / Down', 'Drop through ledges'], ['Q / E', 'Red vial (+hp) / blue vial (energy)'], ['Behind an unaware guard', 'Slash = silent takedown'],
      ['R', 'Restart'], ['Esc / P / pause button', 'Pause / resume']],
    options: [...DEFAULT_OPTIONS, { type: 'choice', key: 'gfx', label: 'Neo art', values: [['32bit', 'Painted sheet'], ['16bit', 'Pixel rig']] }, { type: 'choice', key: 'difficulty', label: 'Difficulty', values: DIFFICULTIES.map((d) => [d, d[0].toUpperCase() + d.slice(1)]) }],
    getSettings: () => settings,
    onSettings: (s) => { settings = s; saveSettings(s); audio.applySettings(s); },
    onPlay: () => { startGame(); menu.close(true); },
    onResume: () => {},
    canResume: () => started,
    onQuit: () => { game = null; bot = null; started = false; delete window.__game; }, // quit to title: the menu reopens on its title view
  });
  menu.open('main');
// menu:end
//! startGame(); // scaffolded with --menu none: no start screen, the game starts at once
}
requestAnimationFrame((t) => { last = t; frame(t); });
