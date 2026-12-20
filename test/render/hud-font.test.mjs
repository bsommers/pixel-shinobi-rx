import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HUD_FONT_FAMILY, HUD_FONT_WOFF2 } from '../../src/render/hud-font.data.js';
import { hudFont, loadHudFont } from '../../src/render/hud-font.js';

test('bundled HUD font: a WOFF2 data URL that matches the shipped asset and never uses the Reserved Font Name', () => {
  assert.equal(HUD_FONT_FAMILY, 'Shinobi Pixel');
  assert.ok(!/press start 2p/i.test(HUD_FONT_FAMILY), 'OFL: a modified version must not use the Reserved Font Name');
  const prefix = 'data:font/woff2;base64,';
  assert.ok(HUD_FONT_WOFF2.startsWith(prefix));
  const bytes = Buffer.from(HUD_FONT_WOFF2.slice(prefix.length), 'base64');
  assert.equal(bytes.subarray(0, 4).toString('latin1'), 'wOF2');
  assert.ok(bytes.length < 16 * 1024, 'subset stays small: ' + bytes.length);
  assert.deepEqual(bytes, fs.readFileSync(new URL('../../assets/fonts/ShinobiPixel.woff2', import.meta.url)), 'data file and asset in sync');
  assert.match(fs.readFileSync(new URL('../../assets/fonts/OFL.txt', import.meta.url), 'utf8'), /SIL OPEN FONT LICENSE Version 1\.1/, 'license ships with the font');
});

test('hudFont puts the bundled family first with a monospace fallback, no faux bold; loadHudFont is a no-op in Node', async () => {
  assert.equal(hudFont(16), '16px "Shinobi Pixel", ui-monospace, monospace');
  assert.equal(await loadHudFont(), false);
});
