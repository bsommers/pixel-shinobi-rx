#!/usr/bin/env node
// Builds Level 3-1: Bamboo Forest (night, outdoor) and writes BOTH copies the game needs, so they can never drift:
//   src/levels/level03.json   (Node tools: botplay, balance, validate-level)
//   src/levels/level03.js     (the browser import; no fetch in the single-file build)
// Run: node tools/levels/build-level03.mjs   Legend: src/levels/level.js (TILE_LEGEND); bamboo painting: src/render/bamboo.js.
// Bamboo reading of the legend: # mossy stone terrace, S stone steps, = wooden rope walkway (one-way), R mossy shrine roof (one-way;
// the '.' tiles under it are the shrine body), T lantern (a stone toro when it stands on stone, else a hanging paper lantern),
// I torii marker, ^ sharpened bamboo stakes, . crumbling ruin wall backdrop, ' ' open moonlit grove (the parallax sky shows through).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const W = 150, H = 18;
const g = Array.from({ length: H }, () => Array(W).fill(' '));
const put = (x, y, c) => { g[y][x] = c; };
const fill = (x0, x1, y0, y1, c = '#') => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };
const stairsUp = (x, top, n = 4) => { for (let i = 0; i < n; i++) fill(x + i, x + i, top + (n - 1 - i), 16, 'S'); };     // rises left to right
const stairsDown = (x, top, n = 4) => { for (let i = 0; i < n; i++) fill(x + i, x + i, top + i, 16, 'S'); };           // falls left to right
const torii = (x, y, w = 4) => { fill(x, x + w - 1, y, y, 'I'); fill(x, x, y + 1, y + 3, 'I'); fill(x + w - 1, x + w - 1, y + 1, y + 3, 'I'); };
const pit = (x0, x1, top) => { fill(x0, x1, top, 14, ' '); fill(x0, x1, 15, 15, '^'); fill(x0, x1, 16, 16); };          // stakes at the bottom
const shrine = (x0, x1, roofY, floorY) => { fill(x0, x1, roofY, roofY, 'R'); fill(x0 + 1, x1 - 1, roofY + 1, floorY - 1, '.'); };

fill(0, W - 1, 17, 17);                                   // bedrock
fill(0, 0, 0, H - 1); fill(W - 1, W - 1, 0, H - 1);       // end walls (the size transform chains levels on these)

// A: forest-floor entry under a torii, floor top at row 13; a stone lantern
fill(1, 10, 13, 16);
put(2, 12, 'N'); put(5, 12, 'r'); put(9, 12, 'T');
torii(3, 9, 4);
// B: mossy steps up to the first terrace
stairsUp(11, 9);
// C: terrace (guard 1), floor top at row 9: a small shrine whose roof is a ledge, a ruin-wall fragment, a stone lantern
fill(15, 30, 9, 16);
fill(15, 16, 5, 8, '.'); shrine(18, 22, 6, 9); put(25, 8, 'T');
// D: broken rope walkway over a stake pit (a 2-tile hole in the middle); a wisp hangs over the hole
fill(31, 40, 15, 15, '^'); fill(31, 40, 16, 16);
fill(31, 33, 9, 9, '='); fill(36, 40, 9, 9, '='); put(31, 8, 'T');
// E: lower terrace, floor top at row 10; a stone block up to a high walkway with a blue vial; guard 2
fill(41, 56, 10, 16); fill(44, 50, 7, 9, '.');
fill(42, 43, 8, 9); fill(44, 50, 6, 6, '='); put(47, 5, 'b'); put(52, 9, 'T');
// F: steps down to the grove floor
stairsDown(57, 11, 3);
// G: grove floor, top at row 13: two stake pits (3 and 2 wide) under an upper walkway; guard 3 between them; red vial
fill(60, 78, 13, 16); pit(64, 66, 13); pit(72, 73, 13);
fill(63, 75, 9, 9, '='); put(69, 8, 'T'); put(76, 12, 'r');
// H: the climb: a stake chasm crossed by rising walkways (gaps 1-2, rises 1-2)
fill(79, 82, 11, 16); fill(83, 92, 15, 15, '^'); fill(83, 92, 16, 16);
fill(84, 86, 9, 9, '='); fill(88, 90, 7, 7, '='); put(87, 6, 'T');
// I: the high shrine plateau, floor top at row 6 (guard 4, a wisp over the shrine roof)
fill(91, 104, 6, 16); shrine(95, 100, 3, 6); put(93, 5, 'T'); put(102, 5, 'T');
// J: a long stair down the hillside to the bamboo flats
stairsDown(105, 7, 6);
// K: bamboo flats, floor top at row 13: a 4-wide pit with a shrine roof to step on, then a 3-wide pit; a wisp; guard 5
fill(111, 130, 13, 16); pit(116, 120, 13); fill(117, 119, 11, 11, 'R'); pit(125, 127, 13);
put(113, 12, 'T'); put(122, 12, 'b'); put(129, 12, 'T');
// L: the exit grove: a last torii, guard 6 at the gate, the shrine gate out
fill(131, 148, 13, 16); torii(138, 9, 4); put(135, 12, 'T'); put(143, 12, 'T');
put(146, 11, 'D'); put(146, 12, 'D');

export const LEVEL03 = {
  id: 'level03',
  title: 'Level 3-1: Bamboo Forest',
  biome: 'bamboo-night',
  playerHp: 5,
  tiles: g.map((r) => r.join('')),
  entities: [
    { kind: 'guard', x: 27, y: 9, hp: 3, speed: 2.2, range: 3.5, count: 1 },
    { kind: 'wisp', x: 35, y: 7.2, speed: 2.8, range: 2.4, count: 1 },
    { kind: 'guard', x: 53, y: 10, hp: 3, speed: 2.4, range: 3, count: 1 },
    { kind: 'guard', x: 69, y: 13, hp: 3, speed: 2.4, range: 2, count: 1 },
    { kind: 'guard', x: 102, y: 6, hp: 3, speed: 2.4, range: 2.5, count: 1 },
    { kind: 'wisp', x: 97.5, y: 1.6, speed: 2.8, range: 2.6, count: 1 },
    { kind: 'wisp', x: 122.5, y: 9.6, speed: 3, range: 2.4, count: 1 },
    { kind: 'guard', x: 112, y: 13, hp: 3, speed: 2.4, range: 2, count: 1 },
    { kind: 'guard', x: 142, y: 13, hp: 3, speed: 2.6, range: 2.5, count: 1 },
  ],
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL('../../src/levels/', import.meta.url);
  const json = JSON.stringify(LEVEL03, null, 2);
  writeFileSync(new URL('level03.json', dir), json + '\n');
  writeFileSync(new URL('level03.js', dir), '// GENERATED by tools/levels/build-level03.mjs (edit that, then rerun). Same data as level03.json.\n'
    + `export const LEVEL03 = Object.freeze(${json});\n`);
  console.log(LEVEL03.tiles.join('\n'));
}
