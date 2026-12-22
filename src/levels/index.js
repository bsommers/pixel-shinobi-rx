// The level order, in one place. Browser code imports levels as modules (no fetch: the single-file build has none); Node tools read the .json twins.
import { LEVEL01 } from './level01.js';
import { LEVEL02 } from './level02.js';
import { LEVEL03 } from './level03.js';
import { LEVEL04 } from './level04.js';
import { LEVEL05 } from './level05.js';

export const LEVELS = Object.freeze([LEVEL01, LEVEL02, LEVEL03, LEVEL04, LEVEL05]);

/** The level with this id, or null. */
export const levelById = (id) => LEVELS.find((l) => l.id === id) ?? null;

/** The level after `id` (a level or an id), or null after the last one / for an unknown id. */
export function nextLevel(id) {
  const key = typeof id === 'string' ? id : id?.id;
  const i = LEVELS.findIndex((l) => l.id === key);
  return i >= 0 && i + 1 < LEVELS.length ? LEVELS[i + 1] : null;
}
