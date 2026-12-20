// Cast sprites (character-kit humanoid rigs, 20x32, facing right). Neo is the Pallet Runner rig (Santa beanie, orange-lens HUD
// glasses, beard, blue vest, katana on the back) given a cool rim light for the night ruins; the guard is a shadow ninja.
// Check sheets: node tools/sprites.mjs src/render/sprites.js --bg '#2a323b'
import { humanoidSpec, buildFacingSprites, HUMANOID_SIZE, HUMANOID_FOOT_ROW } from '../kits/character-kit/humanoid.js';

export const SPRITE_W = HUMANOID_SIZE[0], SPRITE_H = HUMANOID_SIZE[1], FOOT_ROW = HUMANOID_FOOT_ROW;
const OUTLINE = '#a9bccd', GUARD_RIM = '#8696aa'; // cool rim light: a dark rim vanishes on the night ruin wall (tools/sprites.mjs CONTRAST)

export const NEO = humanoidSpec('neo', {
  skin: '#e0a882', eye: '#1a2230', hair: '#8a5a36', beard: '#8a5a36', hat: '#c8202a', trim: '#f2f2f2', glasses: '#f59e2d',
  torso: '#1a2230', vest: '#1e4d8c', badge: '#e6fbff', belt: '#2c2f36', arm: '#2c2f36', glove: '#111318',
  legs: '#1a2230', boot: '#111318', sheath: '#2c2f36', hilt: '#111318', cyan: '#7ce8ff', vialR: '#d8323c', vialB: '#3a7bd5',
}, {
  back: (p, pal, o, top) => { if (!o.climb) { p.line(4, top + 3, 8, top + 14, pal.sheath); p.rect(3, top + 1, 2, 3, pal.hilt); p.set(4, top + 4, pal.cyan); } },
  torso: (p, pal, o, bob, b) => {
    p.rect(b.tx, b.torsoY + bob, b.tw, 6, pal.vest);
    p.vline(b.tx + 4, b.torsoY + bob, 6, pal.torso);                    // open vest front
    if (!o.climb) { p.set(b.tx + 6, b.torsoY + 2 + bob, pal.badge); p.set(b.tx + 1, b.torsoY + 7 + bob, pal.vialR); p.set(b.tx + 3, b.torsoY + 7 + bob, pal.vialB); }
  },
  head: (p, pal, o, top, b) => {
    p.rect(b.hx - 1, top - 2, 8, 2, pal.trim);                           // Santa beanie: brim, crown, pom
    p.rect(b.hx, top - 4, 6, 2, pal.hat); p.rect(b.hx + 1, top - 5, 3, 1, pal.hat);
    p.set(b.hx - 1, top - 5, pal.trim);
    if (o.climb) return;
    p.hline(b.hx + 3, top + 2, 3, pal.glasses);                          // orange HUD lens glasses
    p.rect(b.hx, top + 3, 6, 3, pal.beard); p.rect(b.hx + 1, top + 6, 4, 2, pal.beard);
  },
}, { outline: OUTLINE });

export const GUARD = humanoidSpec('guard', {
  skin: '#b88a6a', eye: '#e8e6f0', hood: '#151a24', torso: '#1c2230', wrap: '#2b3446', sash: '#5a1c24', belt: '#5a1c24',
  arm: '#1c2230', glove: '#0d1016', legs: '#161b26', boot: '#0d1016', hilt: '#3a2a20', steel: '#9aa6b4',
}, {
  back: (p, pal, o, top) => { p.line(3, top + 4, 7, top + 13, pal.hilt); p.set(3, top + 3, pal.steel); },
  torso: (p, pal, o, bob, b) => {
    p.rect(b.tx, b.torsoY + bob, b.tw, 8, pal.torso);
    p.line(b.tx + 1, b.torsoY + bob, b.tx + 5, b.torsoY + 4 + bob, pal.wrap);  // crossed wrap
    p.hline(b.tx, b.torsoY + 7 + bob, b.tw, pal.sash);
  },
  head: (p, pal, o, top, b) => {
    p.rect(b.hx - 1, top - 1, 8, 8, pal.hood);                          // hood + mask
    p.hline(b.hx + 2, top + 2, 4, pal.skin);                             // eye slit
    p.set(b.hx + 4, top + 2, pal.eye);
    p.rect(b.hx - 2, top, 1, 3, pal.wrap);                               // knot tails
  },
}, { outline: GUARD_RIM });

export const SPRITE_SPECS = { neo: NEO, guard: GUARD }; // tools/sprites.mjs export name
export const buildCast = () => buildFacingSprites(SPRITE_SPECS);
