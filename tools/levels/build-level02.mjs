#!/usr/bin/env node
// Builds Level 2-1: Japanese Castle (night, outdoor) and writes BOTH copies the game needs, so they can never drift:
//   src/levels/level02.json   (Node tools: botplay, balance, validate-level)
//   src/levels/level02.js     (the browser import; no fetch in the single-file build)
// Run: node tools/levels/build-level02.mjs   Legend: src/levels/level.js (TILE_LEGEND); castle painting: src/render/castle.js.
// Castle reading of the legend: # rampart stone, S stone steps, = bridge deck (one-way), R kawara roof (one-way), T paper lantern,
// I torii (a row of I is the beam, a lone I the pillar), . castle wall / timber backdrop, ' ' open night sky.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const W = 140, H = 18;
const g = Array.from({ length: H }, () => Array(W).fill(' '));
const put = (x, y, c) => { g[y][x] = c; };
const fill = (x0, x1, y0, y1, c = '#') => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };
const stairsUp = (x, top, n = 4) => { for (let i = 0; i < n; i++) fill(x + i, x + i, top + (n - 1 - i), 16, 'S'); };     // rises left to right
const stairsDown = (x, top, n = 4) => { for (let i = 0; i < n; i++) fill(x + i, x + i, top + i, 16, 'S'); };           // falls left to right
const torii = (x, y, w = 4) => { fill(x, x + w - 1, y, y, 'I'); fill(x, x, y + 1, y + 3, 'I'); fill(x + w - 1, x + w - 1, y + 1, y + 3, 'I'); };

fill(0, W - 1, 17, 17);                                   // bedrock
fill(0, 0, 0, H - 1); fill(W - 1, W - 1, 0, H - 1);       // tower walls at both ends (the size transform chains levels on these)

// A: entry courtyard, floor top at row 13
fill(1, 10, 13, 16); fill(1, 10, 9, 12, '.');
put(3, 12, 'N'); put(7, 12, 'r'); put(5, 8, 'T'); put(9, 8, 'T');
torii(5, 9, 4);
// B: stone steps up to the rampart walk
fill(11, 14, 9, 11, '.'); stairsUp(11, 9);
// C: rampart walk (guard 1), floor top at row 9, with a two-tier gatehouse roof to hop over
fill(15, 32, 9, 16); fill(15, 32, 5, 8, '.'); fill(15, 32, 5, 5, ' ');
fill(19, 26, 7, 7, 'R'); fill(21, 24, 5, 5, 'R'); fill(21, 24, 6, 6, '.'); put(18, 7, 'T'); put(27, 7, 'T');
// D: the curved wooden bridge over the moat, crowned in the middle; spikes in the water below
fill(33, 39, 15, 15, '^'); fill(33, 39, 16, 16);
fill(33, 34, 9, 9, '='); fill(35, 37, 8, 8, '='); fill(38, 39, 9, 9, '='); put(32, 8, 'T'); put(40, 8, 'T');
// E: second rampart (spirit wisp, blue vial, torii), then steps down to the lower court
fill(40, 52, 9, 16); fill(42, 52, 6, 8, '.'); put(48, 8, 'b');
torii(44, 5, 4); put(42, 5, 'T');
fill(53, 56, 9, 12, '.'); stairsDown(53, 10);
// F: lower court, floor top at row 13: a 2-wide spike pit, a stepping roof (one-way) and guard 2
fill(57, 80, 13, 16); fill(60, 61, 13, 14, ' '); fill(60, 61, 14, 14, '^'); fill(60, 61, 15, 16);
fill(57, 80, 10, 12, '.'); fill(66, 69, 11, 11, 'R'); put(67, 10, 'r'); put(64, 9, 'T'); put(74, 9, 'T');
// G: the pagoda chasm: roof tops are the only footing (gaps of 2-3 tiles), spikes below
fill(81, 100, 15, 15, '^'); fill(81, 100, 16, 16);
for (const [x0, x1, y] of [[82, 84, 12], [87, 89, 11], [92, 94, 12], [97, 99, 11]]) { fill(x0, x1, y, y, 'R'); fill(x0 + 1, x1 - 1, y + 1, 14, '.'); }
put(88, 8, 'b'); put(83, 9, 'T'); put(93, 9, 'T');
// H: gate court with steps up to the high keep terrace (guard 3, a 3-wide pit)
fill(101, 105, 12, 16); fill(101, 105, 8, 11, '.'); put(103, 8, 'T');
fill(106, 109, 6, 8, '.'); stairsUp(106, 9);
fill(110, 124, 9, 16); fill(112, 114, 9, 10, ' '); fill(112, 114, 10, 10, '^'); fill(112, 114, 11, 16); fill(110, 124, 5, 8, '.'); fill(110, 124, 5, 5, ' ');
put(111, 8, 'T'); put(118, 8, 'T'); put(122, 8, 'T');
torii(116, 5, 4);
// I: steps down to the exit court, floor top at row 13: red vial, a wisp, guard 4 at the gate, exit gate
fill(125, 128, 9, 12, '.'); stairsDown(125, 10);
fill(129, 138, 13, 16); fill(129, 138, 9, 12, '.'); put(131, 12, 'r'); put(131, 8, 'T'); put(135, 8, 'T');
fill(134, 134, 10, 12, 'I'); fill(134, 134, 10, 10, 'I');
put(137, 11, 'D'); put(137, 12, 'D');

export const LEVEL02 = {
  id: 'level02',
  title: 'Level 2-1: Japanese Castle',
  biome: 'castle-night',
  playerHp: 5,
  tiles: g.map((r) => r.join('')),
  entities: [
    { kind: 'guard', x: 24, y: 9, hp: 3, speed: 2, range: 4, count: 1 },
    { kind: 'wisp', x: 46.5, y: 5.6, speed: 2.6, range: 2.4, count: 1 },
    { kind: 'guard', x: 72, y: 13, hp: 3, speed: 2.2, range: 3, count: 1 },
    { kind: 'guard', x: 117, y: 9, hp: 3, speed: 2.2, range: 3.5, count: 1 },
    { kind: 'wisp', x: 126.5, y: 7.6, speed: 2.8, range: 2.4, count: 1 },
    { kind: 'guard', x: 133, y: 13, hp: 3, speed: 2.4, range: 2.5, count: 1 },
  ],
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL('../../src/levels/', import.meta.url);
  const json = JSON.stringify(LEVEL02, null, 2);
  writeFileSync(new URL('level02.json', dir), json + '\n');
  writeFileSync(new URL('level02.js', dir), '// GENERATED by tools/levels/build-level02.mjs (edit that, then rerun). Same data as level02.json.\n'
    + `export const LEVEL02 = Object.freeze(${json});\n`);
  console.log(LEVEL02.tiles.join('\n'));
}
