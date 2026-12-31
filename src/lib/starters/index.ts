import { duet } from './duet.js';
import { hexKeys } from './hex-keys.js';
import { hexQwerty } from './hex-qwerty.js';
import type { Starter } from './types.js';

export type { Starter };

const forTouch = [duet, hexKeys];
const forKeys = [hexQwerty];

/** Every starter, with those made for the device in hand first. */
export function startersFor(touch: boolean): Starter[] {
  return touch ? [...forTouch, ...forKeys] : [...forKeys, ...forTouch];
}
