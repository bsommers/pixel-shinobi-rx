#!/usr/bin/env node
// Builds Level 1-2: Stone Ruins and writes BOTH copies the game needs, so they can never drift:
//   src/levels/level01.json   (Node tools: botplay, balance, validate-level)
//   src/levels/level01.js     (the browser import; no fetch in the single-file build)
// Run: node tools/levels/build-level01.mjs   Legend: src/levels/level.js (TILE_LEGEND).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The level was 18 rows; the barrel tower needed more on top. Every row below is written in the ORIGINAL 18-row coordinates
// (row 0 = the old ceiling) and shifted down by Y when stored, so rows -Y..-1 are the new rock above the old ceiling.
const W = 160, Y = 8, H = 18 + Y; // Y = 8 (not just the 4 the tower needs) keeps the top tier clear of the HUD on screen
const g = Array.from({ length: H }, () => Array(W).fill('#'));
const put = (x, y, c) => { g[y + Y][x] = c; };
const fill = (x0, x1, y0, y1, c = '#') => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };

fill(1, W - 2, 2, 16, '.');      // the open ruin; rock above row 2 (the vaulted ceiling) and below (bedrock); side walls

// A: entry hall, floor top at row 13
fill(1, 8, 13, 16);
put(3, 12, 'N'); put(7, 12, 'r'); put(5, 9, 'T');
// B: stairs up to the upper terrace (auto step-up climbs 1-tile risers)
for (let i = 0; i < 4; i++) fill(9 + i, 9 + i, 12 - i, 16, 'S');
// C: upper terrace (guard 1 patrols here), floor top at row 9
fill(13, 28, 9, 16); put(18, 5, 'T'); put(25, 5, 'T');
// D: collapsed floor: spike pit, 3 wide
fill(29, 31, 11, 11, '^'); fill(29, 31, 12, 16);
// E: terrace continues; a spirit wisp drifts here; blue vial
fill(32, 44, 9, 16); put(41, 8, 'b'); put(35, 5, 'T');
// crumbling stairs down to the lower gallery
for (let i = 0; i < 4; i++) fill(45 + i, 45 + i, 10 + i, 16, 'S');
// F: lower gallery, floor top at row 13; second pit (2 wide); one-way ledge; guard 2
fill(49, 70, 13, 16);
fill(52, 53, 13, 14, '.'); fill(52, 53, 14, 14, '^');
fill(56, 59, 11, 11, '=');  put(57, 10, 'r'); put(67, 12, 'r');
fill(62, 62, 10, 12, 'I'); put(54, 9, 'T'); put(65, 9, 'T');
// G: flooded crypt: a spike moat (row 14) crossed on three wide one-way ledges (row 11) with 1-tile gaps; blue vial on the middle one
fill(71, 86, 15, 16); fill(71, 86, 14, 14, '^');
fill(71, 75, 11, 11, '='); fill(77, 81, 11, 11, '='); fill(83, 86, 11, 11, '=');
put(78, 10, 'b'); put(75, 7, 'T'); put(81, 7, 'T');
// H: hall, floor top at row 13, then stairs up to the high terrace
fill(87, 94, 13, 16); put(90, 9, 'T');
for (let i = 0; i < 4; i++) fill(95 + i, 95 + i, 12 - i, 16, 'S');
// I: high terrace (floor top row 9) with guard 3, broken by a 2-wide spike pit
fill(99, 111, 9, 16); fill(112, 113, 11, 11, '^'); fill(112, 113, 12, 16); fill(114, 122, 9, 16);
put(103, 5, 'T'); put(110, 5, 'T'); put(118, 5, 'T');
// J: crumbling stairs down to the exit hall
for (let i = 0; i < 4; i++) fill(123 + i, 123 + i, 10 + i, 16, 'S');
// K: the barrel tower. Four floors 4 rows apart: room to hop a cask (3 rows of headroom), too high to jump (4 rows). The only
// way up each storey is a 2-tile chimney at alternate ends with a 2-step stair in it, right where the casks drop: walk the floor
// right and climb at x 158, walk tier 9 left and climb at x 131, walk tier 5 right and climb at x 158, then walk the top tier
// (row 1) left past the Cask Brute to the exit gate. His casks zig-zag down the same way: roll, drop down a chimney onto its
// stair, turn back, roll on down. The mallet waits at the tower foot.
fill(127, 158, -3, 12, '.');                                   // the tower's hall (headroom above the old ceiling)
fill(127, 130, -3, 10);                                        // west wall: you enter under it, at floor level
fill(127, 158, 13, 16); put(157, 12, 'S'); fill(158, 158, 11, 12, 'S'); put(129, 12, 'm');
fill(131, 156, 9, 9); put(132, 8, 'S'); fill(131, 131, 7, 8, 'S'); put(143, 12, 'r');
fill(133, 158, 5, 5); put(157, 4, 'S'); fill(158, 158, 3, 4, 'S'); put(146, 4, 'r');
fill(131, 156, 1, 1);
put(131, -1, 'D'); put(131, 0, 'D');
put(138, -2, 'T'); put(148, -2, 'T'); put(141, 7, 'T'); put(145, 3, 'T'); put(125, 6, 'T');
// background arches / void pockets for depth (decorative, not solid)
fill(14, 16, 3, 4, ' '); fill(38, 40, 2, 3, ' '); fill(76, 80, 3, 4, ' '); fill(105, 107, 2, 3, ' ');

export const LEVEL01 = {
  id: 'level01',
  title: 'Level 1-2: Stone Ruins',
  biome: 'stone-ruins',
  playerHp: 7,
  tiles: g.map((r) => r.join('')),
  entities: [ // the first stage, so gentle: 2-hp guards, one wisp, 7 hp for Neo (docs/plans/barrel-tower.md)
    { kind: 'guard', x: 22, y: 9, hp: 2, speed: 1.8, range: 4, count: 1 },
    { kind: 'wisp', x: 38.5, y: 5.6, speed: 2.2, range: 2.6, count: 1 },
    { kind: 'guard', x: 64, y: 13, hp: 2, speed: 2, range: 3, count: 1 },
    { kind: 'guard', x: 106, y: 9, hp: 2, speed: 2, range: 3.5, count: 1 },
    { kind: 'brute', x: 134.5, y: 1, hp: 4, speed: 4, every: 3.2, dir: 1, wake: 40 },
  ].map((e) => ({ ...e, y: e.y + Y })), // entity rows are in the original coordinates too
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL('../../src/levels/', import.meta.url);
  const json = JSON.stringify(LEVEL01, null, 2);
  writeFileSync(new URL('level01.json', dir), json + '\n');
  writeFileSync(new URL('level01.js', dir), '// GENERATED by tools/levels/build-level01.mjs (edit that, then rerun). Same data as level01.json.\n'
    + `export const LEVEL01 = Object.freeze(${json});\n`);
  console.log(LEVEL01.tiles.join('\n'));
}
