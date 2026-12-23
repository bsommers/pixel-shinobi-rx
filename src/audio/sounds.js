// Pixel Shinobi Rx sound design: pure data, Node-safe. Rendered by audio-kit (renderSfx / renderSong) in tests and
// in the browser (src/audio/player.js). Every sim bus event (src/sim/game.js ev.push) maps to a recipe or a jingle here.
import { DEFAULT_SFX, jingle } from '../kits/audio-kit/index.js';
import { COMBAT_SFX } from '../kits/audio-kit/medieval.js';

/** SFX recipes. Voices: { src: sine|square|saw|triangle|noise, t, dur, gain, att, f: hz | [from, to], filters }. */
export const SHINOBI_SFX = {
  jump: (v) => {
    v({ src: 'triangle', dur: 0.12, gain: 0.12, f: [280, 560] });
    v({ src: 'noise', dur: 0.1, gain: 0.06, f: 1, filters: [{ type: 'bp', f: [900, 2400], q: 1.2 }] });
  },
  // katana swish: a fast band-passed noise sweep with a faint high ring
  slash: (v) => {
    v({ src: 'noise', dur: 0.14, gain: 0.28, att: 0.002, f: 1, filters: [{ type: 'bp', f: [1400, 5200], q: 1.4 }] });
    v({ src: 'sine', dur: 0.1, gain: 0.05, t: 0.02, f: [2600, 1900] });
  },
  strike: COMBAT_SFX['sword-clash'],
  // silent takedown: a muffled body thud, no metal
  takedown: (v) => {
    v({ src: 'sine', dur: 0.24, gain: 0.42, att: 0.002, f: [170, 48] });
    v({ src: 'noise', dur: 0.09, gain: 0.14, f: 1, filters: [{ type: 'lp', f: 600, q: 0.7 }] });
  },
  kill: (v) => {
    v({ src: 'noise', dur: 0.32, gain: 0.2, att: 0.004, f: 1, filters: [{ type: 'bp', f: [900, 220], q: 0.9 }] });
    v({ src: 'square', dur: 0.2, gain: 0.08, f: [480, 110], filters: [{ type: 'lp', f: 1800, q: 0.7 }] });
  },
  hit: DEFAULT_SFX.hurt,
  // guard spots you: a sharp two-note rising sting
  alert: (v, { arp }) => arp(v, [81, 88], 0.07, { src: 'square', dur: 0.1, gain: 0.13, lp: 4000 }),
  pickup: DEFAULT_SFX.pickup,
  potion: (v, { arp }) => arp(v, [67, 71, 74, 79, 83], 0.045, { src: 'sine', dur: 0.09, gain: 0.2 }),
  // the Iron Oni (src/sim/boss.js): a low growling roar, a heavy armour clank, a ground slam, and a long collapse
  roar: (v) => {
    v({ src: 'saw', dur: 0.5, gain: 0.22, att: 0.04, f: [110, 70], filters: [{ type: 'lp', f: [900, 400], q: 2 }] });
    v({ src: 'noise', dur: 0.5, gain: 0.12, att: 0.03, f: 1, filters: [{ type: 'bp', f: [500, 260], q: 1.5 }] });
  },
  bosshit: (v) => {
    v({ src: 'square', dur: 0.12, gain: 0.1, att: 0.001, f: [620, 380], filters: [{ type: 'lp', f: 2600, q: 1 }] });
    v({ src: 'noise', dur: 0.08, gain: 0.16, f: 1, filters: [{ type: 'bp', f: [2200, 1200], q: 2.5 }] });
  },
  slam: (v) => {
    v({ src: 'sine', dur: 0.4, gain: 0.5, att: 0.002, f: [120, 32] });
    v({ src: 'noise', dur: 0.3, gain: 0.2, f: 1, filters: [{ type: 'lp', f: [900, 200], q: 0.8 }] });
  },
  bossdown: (v) => {
    v({ src: 'saw', dur: 0.48, gain: 0.14, att: 0.01, f: [180, 40], filters: [{ type: 'lp', f: [1200, 200], q: 1.5 }] });
    v({ src: 'sine', dur: 0.42, gain: 0.4, t: 0.04, f: [90, 28] });
    v({ src: 'noise', dur: 0.38, gain: 0.14, t: 0.06, f: 1, filters: [{ type: 'lp', f: 700, q: 0.7 }] });
  },
  // the barrel tower (src/sim/barrels.js): the Brute's grunt and heave, a wooden crack, a little vault chime, the mallet fanfare, a heavy whoosh
  throw: (v) => {
    v({ src: 'saw', dur: 0.16, gain: 0.12, att: 0.01, f: [150, 95], filters: [{ type: 'lp', f: 700, q: 1.5 }] });
    v({ src: 'noise', dur: 0.18, gain: 0.1, t: 0.05, f: 1, filters: [{ type: 'bp', f: [400, 900], q: 1 }] });
  },
  smash: (v) => {
    v({ src: 'noise', dur: 0.22, gain: 0.3, att: 0.001, f: 1, filters: [{ type: 'bp', f: [1800, 500], q: 1.2 }] });
    v({ src: 'square', dur: 0.08, gain: 0.08, f: [300, 120], filters: [{ type: 'lp', f: 1500, q: 0.7 }] });
    v({ src: 'noise', dur: 0.12, gain: 0.12, t: 0.06, f: 1, filters: [{ type: 'hp', f: 2500, q: 0.7 }] });
  },
  vault: (v, { arp }) => arp(v, [84, 91], 0.05, { src: 'triangle', dur: 0.08, gain: 0.14 }),
  mallet: (v, { arp }) => arp(v, [60, 64, 67, 72, 76], 0.05, { src: 'square', dur: 0.09, gain: 0.12, lp: 3000 }),
  swing: (v) => {
    v({ src: 'noise', dur: 0.2, gain: 0.26, att: 0.01, f: 1, filters: [{ type: 'bp', f: [400, 1400], q: 1.1 }] });
    v({ src: 'sine', dur: 0.12, gain: 0.08, t: 0.03, f: [180, 90] });
  },
};

/** Sim bus event -> SFX recipe name (win/lose play jingles on the music bus instead). */
export const EVENT_SFX = {
  jump: 'jump', slash: 'slash', strike: 'strike', takedown: 'takedown', kill: 'kill',
  hit: 'hit', alert: 'alert', pickup: 'pickup', potion: 'potion',
  roar: 'roar', bosshit: 'bosshit', slam: 'slam', bossdown: 'bossdown',
  throw: 'throw', smash: 'smash', vault: 'vault', mallet: 'mallet', swing: 'swing',
};
/** Sim bus event -> jingle name. */
export const EVENT_JINGLE = { win: 'win', lose: 'lose' };

/** Stone Ruins theme: D in-scale (miyako-bushi: D Eb G A Bb), 8 bars at 112 bpm, taiko-ish drums. Loops seamlessly. */
export const RUINS_THEME = {
  name: 'ruins',
  bpm: 112,
  bars: 8,
  loop: true,
  channels: {
    lead: {
      wave: 'pulse', duty: 0.25, vel: 0.16, gate: 0.78, sus: 0.45,
      pat: [
        'D5:4 Eb5:2 G5:2 A5:4 G5:4',
        'Bb5:4 A5:2 G5:2 Eb5:4 D5:4',
        'A4:4 Bb4:2 D5:2 Eb5:4 D5:4',
        'D5:8 .:4 A4:4',
        'G5:4 A5:2 Bb5:2 D6:4 Bb5:4',
        'A5:4 G5:2 Eb5:2 G5:8',
        'Eb5:4 D5:2 Bb4:2 A4:4 Bb4:4',
        'D5:12 .:4',
      ],
    },
    bass: {
      wave: 'tri', vel: 0.3, gate: 0.9, sus: 0.8,
      pat: ['D3:6 D3:2 A2:4 D3:4', 'Bb2:6 Bb2:2 A2:4 G2:4', 'D3:6 D3:2 A2:4 D3:4', 'Eb3:6 Eb3:2 D3:8'],
    },
  },
  drums: { vel: 0.3, pat: ['k..t..k.s...t.t.', 'k..t..k.s..tk.s.'] },
};

export const JINGLES = {
  win: jingle('D5:2 G5:2 A5:2 D6:8', { bpm: 132, vel: 0.26, bass: ['D3:4 A2:4 D3:8'] }),
  lose: jingle('A4:3 G4:3 Eb4:3 D4:7', { bpm: 116, vel: 0.24 }),
};

/** Japanese Castle theme: E in-scale (E F A B C), 8 bars at 96 bpm; a dotted, stately march with a thin koto-like lead and taiko. */
export const CASTLE_THEME = {
  name: 'castle',
  bpm: 96,
  bars: 8,
  loop: true,
  channels: {
    lead: {
      wave: 'pulse', duty: 0.125, vel: 0.15, gate: 0.7, sus: 0.4,
      pat: [
        'E5:3 E5:1 B5:4 A5:3 F5:1 E5:4',
        'F5:3 A5:1 B5:4 C6:6 B5:2',
        'A5:3 F5:1 E5:4 B4:3 C5:1 E5:4',
        'F5:6 E5:2 E5:8',
        'E6:3 C6:1 B5:4 A5:3 B5:1 C6:4',
        'B5:3 A5:1 F5:4 E5:8',
        'C5:3 E5:1 F5:4 A5:3 B5:1 A5:4',
        'E5:12 .:4',
      ],
    },
    bass: {
      wave: 'tri', vel: 0.3, gate: 0.85, sus: 0.7,
      pat: ['E3:4 E3:4 B2:4 E3:4', 'F3:4 F3:4 C3:4 B2:4', 'A2:4 A2:4 E3:4 A2:4', 'B2:8 E3:8'],
    },
  },
  drums: { vel: 0.32, pat: ['K...k...t.t.k...', 'k...k...t.t.S...'] },
};

/** Bamboo Forest theme: D yo scale (D E G A B), 8 bars at 84 bpm; a breathy flute line (triangle) over koto arpeggios, light hats. */
export const BAMBOO_THEME = {
  name: 'bamboo',
  bpm: 84,
  bars: 8,
  loop: true,
  channels: {
    flute: {
      wave: 'tri', vel: 0.2, gate: 0.92, sus: 0.7,
      pat: [
        'A4:6 B4:2 D5:8',
        'E5:4 D5:4 B4:8',
        'A4:6 G4:2 E4:4 G4:4',
        'A4:12 .:4',
        'D5:6 E5:2 G5:8',
        'E5:4 D5:2 B4:2 A4:8',
        'B4:6 A4:2 G4:4 E4:4',
        'D4:12 .:4',
      ],
    },
    koto: {
      wave: 'pulse', duty: 0.125, vel: 0.09, gate: 0.35, sus: 0.2,
      pat: [
        'D4:2 A4:2 D5:2 A4:2 D4:2 A4:2 D5:2 A4:2',
        'G3:2 D4:2 G4:2 D4:2 G3:2 D4:2 G4:2 D4:2',
        'E4:2 B4:2 E5:2 B4:2 E4:2 B4:2 E5:2 B4:2',
        'A3:2 E4:2 A4:2 E4:2 D4:2 A4:2 D5:2 .:2',
      ],
    },
    bass: { wave: 'tri', vel: 0.22, gate: 0.95, sus: 0.8, pat: ['D3:16', 'G2:16', 'E3:16', 'A2:8 D3:8'] },
  },
  drums: { vel: 0.18, pat: ['k...h...h...h.h.', 'h...h...h..th...'] },
};

/** Misty Swamp theme: A insen (A Bb D E G), 8 bars at 76 bpm; slow, eerie: a low drone, a hollow lead and sparse high drips. */
export const SWAMP_THEME = {
  name: 'swamp',
  bpm: 76,
  bars: 8,
  loop: true,
  channels: {
    lead: {
      wave: 'tri', vel: 0.18, gate: 0.9, sus: 0.65,
      pat: [
        'E5:8 D5:4 Bb4:4',
        'A4:12 .:4',
        'G4:4 A4:4 Bb4:8',
        'A4:8 E4:8',
        'D5:6 E5:2 G5:8',
        'E5:4 D5:4 Bb4:8',
        'A4:4 Bb4:2 A4:2 G4:8',
        'A4:12 .:4',
      ],
    },
    drips: {
      wave: 'pulse', duty: 0.125, vel: 0.07, gate: 0.5, sus: 0.15,
      pat: ['A5:1 .:7 E6:1 .:7', '.:4 D6:1 .:7 Bb5:1 .:3', 'G5:1 .:5 A5:1 .:9', '.:8 E6:1 .:3 D6:1 .:3'],
    },
    drone: { wave: 'tri', vel: 0.26, gate: 0.98, sus: 0.9, pat: ['A2:16', 'A2:16', 'Bb2:16', 'A2:8 E2:8'] },
  },
  drums: { vel: 0.25, pat: ['k.......t.......', 'k.......t...k.t.'] },
};

/** Boss theme (Level 5-1, the Iron Oni): E in-scale (E F A B C), 8 bars at 144 bpm; a driving pulse lead, an octave bass, war drums. */
export const BOSS_THEME = {
  name: 'boss',
  bpm: 144,
  bars: 8,
  loop: true,
  channels: {
    lead: {
      wave: 'pulse', duty: 0.25, vel: 0.16, gate: 0.6, sus: 0.35,
      pat: [
        'E5:2 F5:2 E5:2 B4:2 C5:4 B4:4',
        'E5:2 F5:2 A5:2 B5:2 C6:4 B5:4',
        'A5:2 F5:2 E5:2 F5:2 A5:4 F5:4',
        'E5:6 F5:2 E5:8',
        'B5:2 C6:2 B5:2 A5:2 F5:4 E5:4',
        'F5:2 A5:2 B5:2 C6:2 E6:4 C6:4',
        'B5:2 A5:2 F5:2 E5:2 F5:2 A5:2 B5:4',
        'E6:8 B5:4 .:4',
      ],
    },
    bass: {
      wave: 'tri', vel: 0.4, gate: 0.6, sus: 0.5,
      pat: ['E2:2 E3:2 E2:2 E3:2 E2:2 E3:2 F2:2 F3:2', 'A2:2 A3:2 A2:2 A3:2 B2:2 B3:2 C3:2 B2:2', 'F2:2 F3:2 F2:2 F3:2 E2:2 E3:2 E2:2 E3:2', 'B2:2 B3:2 B2:2 B3:2 E2:4 E3:4'],
    },
  },
  drums: { vel: 0.4, pat: ['K.k.t.k.K.k.S.t.', 'K.k.t.kkK.t.S.SS'] },
};

/** Biome (level.biome) -> the theme played during a stage in it. */
export const BIOME_MUSIC = { 'stone-ruins': 'ruins', 'castle-night': 'castle', 'bamboo-night': 'bamboo', 'swamp-night': 'swamp' };

/** Game state -> music track (null = silence). Used with audio-kit soundtrack(). Play states are keyed per biome ('play:castle-night');
 *  plain 'play' (an unknown biome) keeps the Stone Ruins theme. */
export const SOUNDTRACK = {
  menu: 'ruins', play: 'ruins', 'play:boss': 'boss', // a level's own `music` (level05: 'boss') overrides its biome theme
  ...Object.fromEntries(Object.entries(BIOME_MUSIC).map(([biome, song]) => ['play:' + biome, song])),
};
export const SONGS = { ruins: RUINS_THEME, castle: CASTLE_THEME, bamboo: BAMBOO_THEME, swamp: SWAMP_THEME, boss: BOSS_THEME };
