// Shared definitions (the contract every module imports). Keep DT, ART, TUNING, GAME_ID: tools depend on them.
// Units: tiles (1 tile = 16 art px) and seconds. y grows DOWN; a body's (x, y) is its FEET centre.
export const DT = 1 / 60;            // fixed simulation step in seconds (botplay, balance and the browser loop all use it)
export const ART = [];               // art rows {module,name,w,h,frames,kind,desc}; read by the library adapter (empty = none yet)
export const TUNING = Object.freeze({
  playerSpeed: 7,                    // run speed, tiles / second
  playerHp: 5,
  gravity: 42, jumpV: 15.5, maxFall: 22, coyote: 0.1, jumpCut: 0.45,
  bodyW: 0.7, bodyH: 1.7,
  hitRadius: 0.5,                    // wisp touch: |dx| < hitRadius and |dy| < hitRadius + 0.45 from Neo's centre
  goalRadius: 0.8,
  invuln: 1,                         // seconds of immunity after a hit
  knockback: 6,
  spikeDamage: 2,
  energyMax: 100, energyRegen: 22,
  slash: Object.freeze({ dur: 0.26, from: 0.04, to: 0.18, reach: 1.7, cost: 12, cooldown: 0.34 }),
  comboWindow: 2,
  potionHeal: 2,
  guard: Object.freeze({ sight: 7, chase: 1.7, reach: 1.35, windup: 0.45, strike: 0.15, recover: 0.55, hurt: 0.3, notice: 1.0 }),
  // the Iron Oni (src/sim/boss.js): body w x h, a low dash (dashH tall, so it can be jumped), timings in seconds; phase 3 scales times by `fast`
  boss: Object.freeze({ w: 1.1, h: 2.3, dashH: 1.3, wake: 2, roar: 1.2, stalk: [0.7, 1.3], windup: 0.65, cutWindup: 0.5, cutReach: 2,
    cutStrike: 0.18, cutRecover: 0.6, dashSpeed: 13, dashMax: 1.3, stagger: 1.1, leapV: 14, recover: 0.8, waveSpeed: 9, waveH: 0.8,
    fast: 0.75, fastSpeed: 1.25, score: 2000, flurry: 3, spinWindup: 0.3, spinH: 1.5 }),
});
export const TILE_PX = 16;           // art pixels per tile
// @pixel_ruins_action (raw-specs styles.md) plus the extra inks the renderer needs.
export const PALETTE = Object.freeze({
  slate: '#4A5560', shadow: '#141A21', amber: '#F59E2D', cyan: '#7CE8FF', moss: '#5B6B46',
  hpRed: '#d8323c', ink: '#0b0f14', paper: '#e8e6f0',
});
// Per-game identity: namespaces localStorage keys so games served from one origin never share scores or settings.
export const GAME_ID = 'pixel-shinobi-rx';
