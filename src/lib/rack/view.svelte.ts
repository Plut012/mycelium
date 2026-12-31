/** How the rack is seen: zoom and pan, and the gestures that change them. No looks. */

import { patching } from './patching.svelte.js';
import { modules } from '$lib/store/rack.svelte.js';
import type { Point } from './cable.js';
import { CELL } from './grid.js';

/** Normally the furthest out you can zoom. A patch too big for that gets more. */
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2;
const WHEEL_STEP = 1.1;
/** Two taps closer together than this, in ms, are a double tap. */
const DOUBLE_TAP = 300;

/** A finger on the screen, in pixels from the viewport's top left corner. */
export interface Finger extends Point {
  id: number;
}

let zoom = $state(1);
let x = $state(0);
let y = $state(0);
let minZoom = MIN_ZOOM;
let viewport = { width: 0, height: 0 };

let pinch: { distance: number; zoom: number } | null = null;
let pan: { finger: Finger; from: Point } | null = null;
let lastTap = 0;

const distance = ([a, b]: Finger[]) => Math.hypot(a.x - b.x, a.y - b.y);

/** Zoom while the point under `at` stays where it is. */
function zoomTo(next: number, at: Point): void {
  next = Math.max(minZoom, Math.min(MAX_ZOOM, next));
  x = at.x - (at.x - x) * (next / zoom);
  y = at.y - (at.y - y) * (next / zoom);
  zoom = next;
}

export const view = {
  /** 1 is 100%. */
  get zoom() { return zoom; },
  /** Where the rack's top left corner is, in viewport pixels. */
  get x() { return x; },
  get y() { return y; },

  /** Back to 100%, at the top left. */
  reset(): void {
    zoom = 1;
    x = 0;
    y = 0;
  },

  /** The size of the element the rack is seen through, in pixels. */
  resize(width: number, height: number): void {
    viewport = { width, height };
  },

  /** Zoom and pan so every module is in view, but no closer than 100%. Resets if there are none. */
  showAll(): void {
    const placed = modules.value;
    if (!placed.length || !viewport.width || !viewport.height) return view.reset();
    const left = CELL * Math.min(...placed.map((m) => m.position.x));
    const top = CELL * Math.min(...placed.map((m) => m.position.y));
    const right = CELL * Math.max(...placed.map((m) => m.position.x + m.size.w));
    // One more row, for the cables hanging from the lowest modules
    const bottom = CELL * (1 + Math.max(...placed.map((m) => m.position.y + m.size.h)));
    zoom = Math.min(1, viewport.width / (right - left), viewport.height / (bottom - top));
    minZoom = Math.min(MIN_ZOOM, zoom);
    x = -left * zoom;
    y = -top * zoom;
  },

  wheel(deltaY: number, at: Point): void {
    zoomTo(deltaY < 0 ? zoom * WHEEL_STEP : zoom / WHEEL_STEP, at);
  },

  /**
   * A finger landed. Two fingers zoom from anywhere. One finger pans, but only
   * on the bare rack, because modules handle their own touches.
   */
  touchStart(fingers: Finger[], onRack: boolean): void {
    if (fingers.length === 2) {
      pinch = { distance: distance(fingers), zoom };
      pan = null;
    } else if (fingers.length === 1 && onRack) {
      pinch = null;
      const now = Date.now();
      if (now - lastTap < DOUBLE_TAP && !patching.selected) {
        view.reset();
        lastTap = 0;
      } else {
        lastTap = now;
      }
      pan = { finger: fingers[0], from: { x, y } };
    }
  },

  touchMove(fingers: Finger[]): void {
    if (fingers.length === 2 && pinch) {
      const [a, b] = fingers;
      const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      zoomTo(pinch.zoom * (distance(fingers) / pinch.distance), middle);
    } else if (fingers.length === 1 && pan && fingers[0].id === pan.finger.id) {
      lastTap = 0; // a slide isn't half of a double tap
      x = pan.from.x + fingers[0].x - pan.finger.x;
      y = pan.from.y + fingers[0].y - pan.finger.y;
    }
  },

  /** A finger lifted. `fingers` are those still down. */
  touchEnd(fingers: Finger[]): void {
    if (fingers.length < 2) pinch = null;
    if (fingers.length === 0) pan = null;
  },
};
