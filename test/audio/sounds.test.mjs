import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderSfx, renderSong, describeSong, pcmStats } from '../../src/kits/audio-kit/index.js';
import { SHINOBI_SFX, EVENT_SFX, EVENT_JINGLE, JINGLES, SONGS, SOUNDTRACK, RUINS_THEME, BIOME_MUSIC } from '../../src/audio/sounds.js';
import { LEVELS } from '../../src/levels/index.js';
import { createAudio, mixGains, SAMPLE_RATE } from '../../src/audio/player.js';
import { createBus } from '../../src/core/events.js';

const simEvents = () => [...new Set(['game.js', 'boss.js', 'barrels.js'].flatMap((f) => [...readFileSync(new URL('../../src/sim/' + f, import.meta.url), 'utf8')
  .matchAll(/ev\.push\('([a-z]+)'\)/g)].map((m) => m[1])))];

test('every sim bus event has a sound', () => {
  const evs = simEvents();
  assert.ok(evs.length >= 10, `found ${evs}`);
  for (const e of evs) assert.ok(EVENT_SFX[e] || EVENT_JINGLE[e], `no sound for sim event "${e}"`);
  for (const n of Object.values(EVENT_SFX)) assert.ok(SHINOBI_SFX[n], `missing recipe ${n}`);
  for (const n of Object.values(EVENT_JINGLE)) assert.ok(JINGLES[n], `missing jingle ${n}`);
  for (const n of Object.values(SOUNDTRACK)) assert.ok(n === null || SONGS[n], `missing song ${n}`);
});

test('every SFX renders short, audible and unclipped', () => {
  for (const name of Object.keys(SHINOBI_SFX)) {
    const s = pcmStats(renderSfx(SHINOBI_SFX, name, SAMPLE_RATE));
    assert.ok(s.len / SAMPLE_RATE < 0.6, `${name} too long: ${s.len / SAMPLE_RATE}s`);
    assert.ok(s.rms > 0.005, `${name} near-silent (rms ${s.rms})`);
    assert.ok(s.peak <= 0.98, `${name} clips (peak ${s.peak})`);
  }
});

test('SFX render is deterministic', () => {
  assert.deepEqual(renderSfx(SHINOBI_SFX, 'slash', SAMPLE_RATE), renderSfx(SHINOBI_SFX, 'slash', SAMPLE_RATE));
});

test('ruins theme: 8 bars, loops, ~17 s, audible', () => {
  const d = describeSong(RUINS_THEME);
  assert.equal(d.loop, true);
  assert.ok(Math.abs(d.length - (8 * 4 * 60) / 112) < 1e-6);
  const s = pcmStats(renderSong(RUINS_THEME, SAMPLE_RATE));
  assert.ok(s.rms > 0.02 && s.peak <= 1, JSON.stringify(s));
});

test('every biome theme: 8 bars, loops, audible, unclipped, and the four are different songs', () => {
  const seen = new Set();
  for (const [name, song] of Object.entries(SONGS)) {
    const d = describeSong(song);
    assert.equal(d.loop, true, name); assert.equal(song.bars, 8, name);
    assert.ok(Math.abs(d.length - (8 * 4 * 60) / song.bpm) < 1e-6, name);
    const pcm = renderSong(song, SAMPLE_RATE), s = pcmStats(pcm);
    assert.ok(s.rms > 0.02 && s.peak <= 0.98, `${name}: ${JSON.stringify(s)}`);
    const key = Array.from(pcm.subarray(0, 4000), (v) => Math.round(v * 100)).join();
    assert.ok(!seen.has(key), `${name} sounds like another theme`); seen.add(key);
  }
});

test('every level biome has its own theme, and play states map to it', () => {
  for (const lvl of LEVELS) {
    const biome = lvl.biome ?? 'stone-ruins';
    assert.ok(SONGS[BIOME_MUSIC[biome]], `no theme for ${biome}`);
    assert.equal(SOUNDTRACK['play:' + biome], BIOME_MUSIC[biome]);
  }
  assert.equal(new Set(Object.values(BIOME_MUSIC)).size, Object.keys(BIOME_MUSIC).length, 'one theme per biome');
});

test('jingles are one-shot and short', () => {
  for (const [name, song] of Object.entries(JINGLES)) {
    assert.equal(song.loop, false, name);
    const s = pcmStats(renderSong(song, SAMPLE_RATE));
    assert.ok(s.len / SAMPLE_RATE < 3 && s.rms > 0.01, `${name}: ${JSON.stringify(s)}`);
  }
});

test('mixGains: mute zeroes master, values are clamped, defaults fill gaps', () => {
  assert.equal(mixGains({ mute: true, master: 1 }).master, 0);
  assert.equal(mixGains({ master: 3 }).master, 1);
  assert.equal(mixGains({ sfx: -1 }).sfx, 0);
  assert.deepEqual(mixGains({}), { master: 0.8, sfx: 1, music: 0.7 * 0.55 });
});

// Minimal fake of the WebAudio surface the player uses.
function fakeCtx(log) {
  return class {
    constructor() { this.state = 'suspended'; this.currentTime = 0; this.destination = {}; }
    resume() { this.state = 'running'; }
    createGain() { return { gain: { value: 1 }, connect() {} }; }
    createBuffer(ch, n) { const d = new Float32Array(n); return { length: n, getChannelData: () => d }; }
    createBufferSource() {
      const src = { connect() {}, start() { log.push(['start', src.buffer.length, src.loop]); }, stop() { log.push(['stop']); } };
      return src;
    }
  };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

test('player: silent until unlock, then routes bus events and loops music', async () => {
  const log = [], bus = createBus();
  const audio = createAudio({ getSettings: () => ({ mute: false }), AudioCtx: fakeCtx(log) });
  audio.attach(bus);
  audio.setState('menu');
  bus.emit('slash');
  assert.equal(log.length, 0, 'nothing plays before a gesture');
  audio.unlock(); await flush();
  assert.equal(audio.ready, true);
  audio.setState('menu');
  assert.ok(log.some(([k, , loop]) => k === 'start' && loop), 'music loops after unlock');
  const before = log.length;
  bus.emit('slash'); bus.emit('slash'); // same instant: deduped
  assert.equal(log.length - before, 1);
  bus.emit('win');
  assert.deepEqual(log.at(-2), ['stop'], 'jingle stops the music');
  assert.equal(log.at(-1)[2], false, 'jingle is one-shot');
});

test('player: no AudioContext (Node, old browser) is a no-op', () => {
  const audio = createAudio({ AudioCtx: undefined });
  audio.unlock(); audio.sfx('slash'); audio.setState('play'); audio.applySettings({});
  assert.equal(audio.ready, false);
});

test('player: switching stage biome switches the theme; the same biome keeps it playing', async () => {
  const log = [];
  const audio = createAudio({ getSettings: () => ({}), AudioCtx: fakeCtx(log) });
  audio.unlock(); await flush();
  const starts = () => log.filter(([k]) => k === 'start').map(([, len]) => len);
  audio.setState('play', 'stone-ruins');
  audio.setState('play', 'stone-ruins');
  assert.equal(starts().length, 1, 'same track: no restart');
  audio.setState('play', 'castle-night');
  audio.setState('play', 'swamp-night');
  const lens = starts();
  assert.equal(lens.length, 3);
  assert.equal(lens[0], renderSong(SONGS.ruins, SAMPLE_RATE).length);
  assert.equal(lens[1], renderSong(SONGS.castle, SAMPLE_RATE).length);
  assert.equal(lens[2], renderSong(SONGS.swamp, SAMPLE_RATE).length);
  audio.setState('play', 'no-such-biome');
  assert.equal(starts().at(-1), renderSong(SONGS.ruins, SAMPLE_RATE).length, 'unknown biome falls back to the ruins theme');
});

test('a level that names its own music plays it (level05: the boss theme)', () => {
  for (const lvl of LEVELS.filter((l) => l.music)) {
    assert.ok(SONGS[lvl.music], `no song ${lvl.music}`);
    assert.equal(SOUNDTRACK['play:' + lvl.music], lvl.music);
  }
  assert.ok(LEVELS.some((l) => l.music === 'boss'));
});
