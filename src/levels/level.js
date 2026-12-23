// Level schema for Pixel Shinobi Rx (pure, Node-safe). tools/validate-level.mjs runs validateLevel() on every src/levels/*.json.
// A level is either a TILE level ({tiles: string[] rows, entities}) or a legacy open level ({width, height, player, goal, entities}),
// which parseLevel turns into a flat-floor room so generic tools and tests keep working.
// Coordinates are tiles: x right, y down; tile (c, r) covers [c, c+1) x [r, r+1).

export const TILE_LEGEND = Object.freeze({
  '#': 'stone (solid)', S: 'stair block (solid)', '=': 'one-way ledge', '^': 'spikes (hazard)',
  '.': 'ruin wall (background)', ' ': 'dark void (background)', T: 'torch (background)', I: 'iron grate (background)',
  R: 'kawara roof (one-way, castle)', N: 'Neo spawn (feet on the tile below)', D: 'exit gate (goal, 2 tiles tall)', r: 'red vial pickup', b: 'blue vial pickup', m: 'mallet pickup (smashes casks)',
});
export const ENTITY_KINDS = Object.freeze(['guard', 'wisp', 'boss', 'brute']);

const SOLID = new Set(['#', 'S']);

/** What a marker tile (N, r, b, m) leaves behind: the backdrop of its left, right, upper or lower neighbour ('.' wall or ' ' open sky), else '.'. */
function backdrop(cell, c, r) {
  for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const ch = cell[r + dr]?.[c + dc]; if (ch === '.' || ch === ' ') return ch; }
  return '.';
}

/** Static, per-level map data shared by every clone of a game: never mutated after parse. */
export function parseLevel(def = {}) {
  let rows = Array.isArray(def.tiles) && def.tiles.length ? def.tiles.map(String) : null;
  let spawn = null, goal = null;
  const pickups = [];
  if (!rows) { // legacy open level: a flat floor one row below the player
    const W = Math.max(2, Math.round(def.width ?? 20)), H = Math.max(3, Math.round(def.height ?? 12));
    const p = def.player ?? { x: 1, y: H / 2 }, gl = def.goal ?? { x: W - 1, y: H / 2 };
    const floor = Math.min(H - 1, Math.floor(p.y) + 1);
    rows = Array.from({ length: H }, (_, r) => (r >= floor ? '#' : '.').repeat(W));
    spawn = { x: p.x, y: floor };
    goal = { x: gl.x, y: gl.y };
  }
  const H = rows.length, W = Math.max(...rows.map((r) => r.length));
  const cell = rows.map((r) => r.padEnd(W, '.').split(''));
  const doors = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const ch = cell[r][c];
    if (ch === 'N') { spawn ??= { x: c + 0.5, y: r + 1 }; cell[r][c] = backdrop(cell, c, r); }
    else if (ch === 'D') doors.push({ c, r });
    else if (ch === 'r' || ch === 'b' || ch === 'm') { pickups.push({ kind: { r: 'red', b: 'blue', m: 'mallet' }[ch], x: c + 0.5, y: r + 0.5 }); cell[r][c] = backdrop(cell, c, r); }
  }
  if (doors.length) { const top = Math.min(...doors.map((d) => d.r)), bot = Math.max(...doors.map((d) => d.r)); goal ??= { x: doors[0].c + 0.5, y: (top + bot + 1) / 2 }; }
  spawn ??= { x: 1.5, y: H - 1 };
  goal ??= { x: W - 1.5, y: H - 2 };
  const at = (c, r) => (r < 0 || r >= H || c < 0 || c >= W ? '#' : cell[r][c]);
  return {
    W, H, cell, spawn, goal, pickups,
    biome: def.biome ?? 'stone-ruins', music: def.music ?? null, final: !!def.final,
    at,
    solid: (c, r) => SOLID.has(at(c, r)),
    oneway: (c, r) => { const ch = at(c, r); return ch === '=' || ch === 'R'; },
    spike: (c, r) => at(c, r) === '^',
  };
}

/** {ok, errors}: the game's own schema, run by tools/validate-level.mjs after its generic checks. */
export function validateLevel(def) {
  const errors = [];
  if (Array.isArray(def.tiles)) {
    const W = def.tiles[0]?.length ?? 0;
    def.tiles.forEach((row, i) => {
      if (typeof row !== 'string') errors.push(`tiles[${i}] is not a string`);
      else {
        if (row.length !== W) errors.push(`tiles[${i}] has length ${row.length}, expected ${W}`);
        const bad = [...row].filter((ch) => !(ch in TILE_LEGEND));
        if (bad.length) errors.push(`tiles[${i}] has unknown tiles: ${[...new Set(bad)].join('')}`);
      }
    });
    const all = def.tiles.join('');
    if ((all.match(/N/g) ?? []).length !== 1) errors.push('need exactly one N (Neo spawn)');
    if (!all.includes('D')) errors.push('need an exit gate D');
  }
  for (const [i, e] of (def.entities ?? []).entries()) {
    if (!e || typeof e.x !== 'number' || typeof e.y !== 'number') errors.push(`entities[${i}] needs numeric x, y`);
    if (e?.kind !== undefined && !ENTITY_KINDS.includes(e.kind)) errors.push(`entities[${i}].kind "${e.kind}" is not one of ${ENTITY_KINDS.join(', ')}`);
  }
  return { ok: errors.length === 0, errors };
}
