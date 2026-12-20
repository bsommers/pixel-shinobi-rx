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
});
export const TILE_PX = 16;           // art pixels per tile
// @pixel_ruins_action (raw-specs styles.md) plus the extra inks the renderer needs.
export const PALETTE = Object.freeze({
  slate: '#4A5560', shadow: '#141A21', amber: '#F59E2D', cyan: '#7CE8FF', moss: '#5B6B46',
  hpRed: '#d8323c', ink: '#0b0f14', paper: '#e8e6f0',
});
// Per-game identity: namespaces localStorage keys so games served from one origin never share scores or settings.
export const GAME_ID = 'pixel-shinobi-rx';
