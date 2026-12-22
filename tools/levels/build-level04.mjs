#!/usr/bin/env node
// Builds Level 4-1: Misty Swamp (night, outdoor) and writes BOTH copies the game needs, so they can never drift:
//   src/levels/level04.json   (Node tools: botplay, balance, validate-level)
//   src/levels/level04.js     (the browser import; no fetch in the single-file build)
// Run: node tools/levels/build-level04.mjs   Legend: src/levels/level.js (TILE_LEGEND); swamp painting: src/render/swamp.js.
// Swamp reading of the legend: # sunken mossy stone, S stone steps, = boardwalk on pilings (one-way), R mossy shrine roof (one-way;
// the '.' under it is the shrine body), T an iron brazier when it stands on stone (a live flame), else a hanging lantern, I torii,
// ^ deep swamp water (the hazard: two rows deep, a stone bed under it), . crumbling ruin wall, ' ' open misty swamp (the parallax sky).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const W = 150, H = 18;
const g = Array.from({ length: H }, () => Array(W).fill(' '));
const put = (x, y, c) => { g[y][x] = c; };
const fill = (x0, x1, y0, y1, c = '#') => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };
const stairsUp = (x, top, n = 4) => { for (let i = 0; i < n; i++) fill(x + i, x + i, top + (n - 1 - i), 16, 'S'); };     // rises left to right
const stairsDown = (x, top, n = 4) => { for (let i = 0; i < n; i++) fill(x + i, x + i, top + i, 16, 'S'); };           // falls left to right
const torii = (x, y, w = 4) => { fill(x, x + w - 1, y, y, 'I'); fill(x, x, y + 1, y + 3, 'I'); fill(x + w - 1, x + w - 1, y + 1, y + 3, 'I'); };
const water = (x0, x1) => { fill(x0, x1, 0, 13, ' '); fill(x0, x1, 14, 15, '^'); fill(x0, x1, 16, 16); };                 // open air down to the water
const shrine = (x0, x1, roofY, floorY) => { fill(x0, x1, roofY, roofY, 'R'); fill(x0 + 1, x1 - 1, roofY + 1, floorY - 1, '.'); };

fill(0, W - 1, 17, 17);                                   // bedrock
fill(0, 0, 0, H - 1); fill(W - 1, W - 1, 0, H - 1);       // end walls (the size transform chains levels on these)

// A: the landing, floor top at row 13: a brazier and a red vial
fill(1, 10, 13, 16);
put(2, 12, 'N'); put(5, 12, 'r'); put(9, 12, 'T');
// B: a pool crossed on two stepping stones (gaps 2, 3, 2); a wisp over the middle gap
water(11, 21); fill(13, 14, 12, 16); fill(18, 19, 12, 16);
// C: sunken terrace, floor top at row 10, with a shrine (its roof a ledge) and a brazier; guard 1
fill(22, 36, 10, 16); shrine(26, 31, 7, 10); put(24, 9, 'T');
// D: a long boardwalk over open water with two breaks (2 and 3 wide); blue vial on it, a wisp over the second break, a hanging lantern
water(37, 58); fill(37, 42, 10, 10, '='); fill(45, 50, 10, 10, '='); fill(54, 58, 10, 10, '='); put(47, 9, 'b'); put(44, 7, 'T');
// E: ruined terrace, floor top at row 11: a broken wall with a walkway on top (red vial up there); guard 2
fill(59, 72, 11, 16); fill(62, 66, 8, 10, '.'); fill(62, 66, 7, 7, '='); put(64, 6, 'r'); put(68, 10, 'T');
// F: steps down into the bog
stairsDown(73, 12, 2);
// G: the bog, floor top at row 13: a 3-wide pool, then a 4-wide pool with a stilted shrine roof to step on; guards 3 and 4
fill(75, 96, 13, 16); water(79, 81); water(86, 89); fill(87, 88, 11, 11, 'R');
put(77, 12, 'T'); put(84, 9, 'T'); put(95, 12, 'T');
// H: the climb into the willow ruins: boardwalks rising over open water (rises of 2), up to a high plateau with a torii (guard 5, a wisp)
fill(97, 100, 11, 16); water(101, 110); fill(102, 104, 9, 9, '='); fill(107, 109, 7, 7, '=');
fill(111, 122, 6, 16); torii(114, 2, 4); put(112, 5, 'T'); put(121, 5, 'T');
// I: a long stair down to the marsh
stairsDown(123, 7, 6);
// J: the exit marsh, floor top at row 13: a pool split by one stone, a 2-wide pool; a wisp; guard 6 and the gate guard
fill(129, 148, 13, 16); water(133, 137); fill(135, 135, 12, 16); water(141, 142);
put(131, 12, 'T'); put(139, 12, 'T'); put(145, 12, 'T');
put(147, 11, 'D'); put(147, 12, 'D');

export const LEVEL04 = {
  id: 'level04',
  title: 'Level 4-1: Misty Swamp',
  biome: 'swamp-night',
  playerHp: 5,
  tiles: g.map((r) => r.join('')),
  entities: [
    { kind: 'wisp', x: 16.5, y: 9.2, speed: 2.8, range: 2.4, count: 1 },
    { kind: 'guard', x: 34, y: 10, hp: 3, speed: 2.4, range: 2, count: 1 },
    { kind: 'wisp', x: 52.5, y: 7.6, speed: 3, range: 2.6, count: 1 },
    { kind: 'guard', x: 70, y: 11, hp: 3, speed: 2.4, range: 2.5, count: 1 },
    { kind: 'guard', x: 83.5, y: 13, hp: 3, speed: 2.4, range: 1.2, count: 1 },
    { kind: 'guard', x: 93, y: 13, hp: 3, speed: 2.6, range: 2, count: 1 },
    { kind: 'guard', x: 119, y: 6, hp: 3, speed: 2.6, range: 2.5, count: 1 },
    { kind: 'wisp', x: 116.5, y: 1.6, speed: 3, range: 2.6, count: 1 },
    { kind: 'wisp', x: 138.5, y: 9.4, speed: 3, range: 2.4, count: 1 },
    { kind: 'guard', x: 131.5, y: 13, hp: 3, speed: 2.6, range: 1, count: 1 },
    { kind: 'guard', x: 144, y: 13, hp: 3, speed: 2.8, range: 1.5, count: 1 },
  ],
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL('../../src/levels/', import.meta.url);
  const json = JSON.stringify(LEVEL04, null, 2);
  writeFileSync(new URL('level04.json', dir), json + '\n');
  writeFileSync(new URL('level04.js', dir), '// GENERATED by tools/levels/build-level04.mjs (edit that, then rerun). Same data as level04.json.\n'
    + `export const LEVEL04 = Object.freeze(${json});\n`);
  console.log(LEVEL04.tiles.join('\n'));
}
