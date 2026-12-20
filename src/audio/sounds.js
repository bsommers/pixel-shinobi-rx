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
};

/** Sim bus event -> SFX recipe name (win/lose play jingles on the music bus instead). */
export const EVENT_SFX = {
  jump: 'jump', slash: 'slash', strike: 'strike', takedown: 'takedown', kill: 'kill',
  hit: 'hit', alert: 'alert', pickup: 'pickup', potion: 'potion',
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

/** Game state -> music track (null = silence). Used with audio-kit soundtrack(). */
export const SOUNDTRACK = { menu: 'ruins', play: 'ruins' };
export const SONGS = { ruins: RUINS_THEME };
