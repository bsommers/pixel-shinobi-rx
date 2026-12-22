#!/usr/bin/env node
// Renders every theme in src/audio/sounds.js (SONGS) to out/audio/<name>.wav, two loops each, and prints length and loudness,
// so the music can be heard and compared without a browser. Run: node tools/audio/preview-music.mjs [--loops n]
import { mkdirSync, writeFileSync } from 'node:fs';
import { renderSong, pcmStats, toWav } from '../../src/kits/audio-kit/index.js';
import { SONGS } from '../../src/audio/sounds.js';
import { SAMPLE_RATE } from '../../src/audio/player.js';

const i = process.argv.indexOf('--loops'), loops = Math.max(1, Math.min(8, Number(process.argv[i + 1]) || 2));
const dir = new URL('../../out/audio/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const [name, song] of Object.entries(SONGS)) {
  const pcm = renderSong(song, SAMPLE_RATE), s = pcmStats(pcm), out = new Float32Array(pcm.length * loops);
  for (let k = 0; k < loops; k++) out.set(pcm, k * pcm.length);
  writeFileSync(new URL(name + '.wav', dir), toWav(out, SAMPLE_RATE));
  console.log(`${name.padEnd(8)} ${song.bpm} bpm  ${(pcm.length / SAMPLE_RATE).toFixed(1)} s/loop  rms ${s.rms.toFixed(3)}  peak ${s.peak.toFixed(2)}  -> out/audio/${name}.wav`);
}
