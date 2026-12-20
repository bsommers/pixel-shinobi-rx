// Registers the bundled HUD font ("Shinobi Pixel", an OFL subset of Press Start 2P; see assets/fonts/OFL.txt) with the page.
// Canvas text only uses a web font once it is loaded, so call this at boot; the HUD redraws every frame and picks it up.
import { HUD_FONT_FAMILY, HUD_FONT_WOFF2 } from './hud-font.data.js';

export { HUD_FONT_FAMILY };
/** CSS font shorthand for HUD text: the bundled pixel font, then monospace while it loads or if it fails. */
export const hudFont = (px) => `${px}px "${HUD_FONT_FAMILY}", ui-monospace, monospace`;

/** -> Promise<boolean>: true once the font is registered and loaded; false where there is no FontFace (Node) or it fails. */
export function loadHudFont(doc = globalThis.document) {
  if (!doc?.fonts || typeof FontFace === 'undefined') return Promise.resolve(false);
  const face = new FontFace(HUD_FONT_FAMILY, `url(${HUD_FONT_WOFF2})`);
  doc.fonts.add(face);
  return face.load().then(() => true, () => false);
}
