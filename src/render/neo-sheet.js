// Neo from the painted 5x4 sheet (settings.gfx === '32bit'). Frames are pre-scaled to screen px by
// tools/sprites/build-neo-sheet.mjs, face right, and carry a ground pivot (px, py) at the centre of the stance.
import { NEO_SHEET, NEO_SHEET_PNG } from './neo-sheet.data.js';
import { TUNING as T } from '../core/defs.js';

const A = NEO_SHEET.anims;
export const POTION_DUR = 0.36; // s: raise the golden vial (frame 15), then cast it (frame 16)
const cycle = (anim, t) => anim.frames[Math.floor(t * anim.fps) % anim.frames.length];

/** A vial count dropped between two snapshots = a potion was used (render-side; the sim needs no extra field). */
export const usedPotion = (prev, p) => !!prev && (p.red < prev.red || p.blue < prev.blue);

/** Player snapshot (+ win: level won) + view anim ('idle'|'run'|'jump'|'stun'|...) + seconds in that anim (+ seconds
 *  since a potion, or -1) -> sheet frame index. Priority: victory > attack > potion > crouch > state anims. Pure. */
export function pickNeoFrame(p, anim, t, potionT = -1) {
  if (p.win) return A.victory.frames[0];
  if (p.atk >= 0) {
    const k = Math.min(A.attack.frames.length - 1, Math.floor((p.atk / T.slash.dur) * A.attack.frames.length));
    return A.attack.frames[Math.max(0, k)];
  }
  if (potionT >= 0 && potionT < POTION_DUR) {
    const f = A.special.frames; // [15 raise, 16 cast, ...]
    return potionT < POTION_DUR / 2 ? f[0] : f[1];
  }
  if (p.crouch) return A.crouch.frames[0];
  if (anim === 'stun') return A.guard.frames[0];
  if (anim === 'jump') return p.vy < 0 ? A.run.frames[2] : A.run.frames[4];
  if (anim === 'run') return cycle(A.run, t);
  return cycle(A.idle, t);
}

/** Browser: lazily decodes the atlas. draw() returns false until it is ready, so the caller can fall back to the rig. */
export function createNeoSheet() {
  const img = typeof Image === 'function' ? Object.assign(new Image(), { src: NEO_SHEET_PNG }) : null;
  let anim = 'idle', t = 0, potionT = -1, prev = null;
  return {
    reset() { anim = 'idle'; t = 0; potionT = -1; prev = null; },
    get ready() { return !!(img && img.complete && img.naturalWidth); },
    draw(g, p, viewAnim, dt, sx, sy, face) {
      if (!this.ready) return false;
      if (viewAnim !== anim) { anim = viewAnim; t = 0; } else t += dt;
      if (usedPotion(prev, p)) potionT = 0; else if (potionT >= 0) potionT += dt;
      prev = { red: p.red, blue: p.blue };
      const f = NEO_SHEET.frames[pickNeoFrame(p, anim, t, potionT)];
      g.save(); g.translate(Math.round(sx), Math.round(sy)); if (face < 0) g.scale(-1, 1);
      g.drawImage(img, f.x, f.y, f.w, f.h, -f.px, -f.py, f.w, f.h);
      g.restore();
      return true;
    },
  };
}
