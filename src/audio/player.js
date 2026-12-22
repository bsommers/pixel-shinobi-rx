// Browser audio: pre-renders src/audio/sounds.js with audio-kit into AudioBuffers, then plays SFX on sim bus events
// and loops the music for the current game state. Nothing is created until unlock() runs inside a user gesture
// (autoplay policy), so headless smoke runs and Node imports never touch WebAudio.
import { renderSfx, renderSong, soundtrack } from '../kits/audio-kit/index.js';
import { SHINOBI_SFX, EVENT_SFX, EVENT_JINGLE, JINGLES, SONGS, SOUNDTRACK } from './sounds.js';

export const SAMPLE_RATE = 22050;
const MIN_GAP = 0.035; // s: the same SFX twice inside this window plays once

/** Settings -> bus gains. Pure. */
export function mixGains(s = {}) {
  const v = (x, d) => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : d);
  const master = s.mute ? 0 : v(s.master, 0.8);
  return { master, sfx: v(s.sfx, 1), music: v(s.music, 0.7) * 0.55 };
}

export function createAudio({ getSettings = () => ({}), AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext } = {}) {
  let ctx = null, buses = null, buffers = null, musicSrc = null, track, pending;
  const lastAt = new Map(), st = soundtrack(SOUNDTRACK);

  function toBuffer(pcm) { const b = ctx.createBuffer(1, pcm.length, SAMPLE_RATE); b.getChannelData(0).set(pcm); return b; }
  function prerender() {
    buffers = { sfx: {}, jingle: {}, song: {} };
    for (const name of Object.keys(SHINOBI_SFX)) buffers.sfx[name] = toBuffer(renderSfx(SHINOBI_SFX, name, SAMPLE_RATE));
    for (const [name, song] of Object.entries(JINGLES)) buffers.jingle[name] = toBuffer(renderSong(song, SAMPLE_RATE));
    for (const [name, song] of Object.entries(SONGS)) buffers.song[name] = toBuffer(renderSong(song, SAMPLE_RATE));
    if (pending !== undefined) { const t = pending; pending = undefined; startMusic(t); }
  }
  function play(buf, bus, loop = false) {
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = loop; src.connect(bus); src.start(); return src;
  }
  function stopMusic() { try { musicSrc?.stop(); } catch { /* already stopped */ } musicSrc = null; }
  function startMusic(name) {
    stopMusic(); track = name;
    if (!ctx || !name) return;
    if (!buffers) { pending = name; return; }
    if (buffers.song[name]) musicSrc = play(buffers.song[name], buses.music, true);
  }

  const api = {
    get ready() { return !!buffers; },
    /** Call from a keydown/pointerdown handler. Safe to call repeatedly. */
    unlock() {
      if (!AudioCtx) return;
      if (!ctx) {
        ctx = new AudioCtx();
        buses = { master: ctx.createGain(), sfx: ctx.createGain(), music: ctx.createGain() };
        buses.sfx.connect(buses.master); buses.music.connect(buses.master); buses.master.connect(ctx.destination);
        api.applySettings(getSettings());
        setTimeout(prerender, 0); // keep the gesture handler fast
      }
      if (ctx.state === 'suspended') ctx.resume?.();
    },
    applySettings(s) {
      if (!buses) return;
      const g = mixGains(s);
      for (const k of ['master', 'sfx', 'music']) buses[k].gain.value = g[k];
    },
    sfx(name) {
      if (!buffers?.sfx[name]) return;
      const now = ctx.currentTime;
      if (now - (lastAt.get(name) ?? -1) < MIN_GAP) return;
      lastAt.set(name, now); play(buffers.sfx[name], buses.sfx);
    },
    jingle(name) { if (buffers?.jingle[name]) { stopMusic(); play(buffers.jingle[name], buses.music); } },
    /** Game state ('menu' | 'play' | 'over') and the stage's biome -> switch music when the mapped track changes. */
    setState(state, biome) {
      const key = state === 'play' && biome && Object.hasOwn(SOUNDTRACK, 'play:' + biome) ? 'play:' + biome : state;
      const t = st.changed(key); if (t !== undefined) startMusic(t); else if (ctx && track && !musicSrc && buffers) startMusic(track);
    },
    /** Route every mapped sim event on a bus (src/core/events.js) to a sound. */
    attach(bus) {
      for (const [ev, name] of Object.entries(EVENT_SFX)) bus.on(ev, () => api.sfx(name));
      for (const [ev, name] of Object.entries(EVENT_JINGLE)) bus.on(ev, () => api.jingle(name));
    },
  };
  return api;
}
