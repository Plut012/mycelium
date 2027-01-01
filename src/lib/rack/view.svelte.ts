/** How the wall is seen: zoom and pan, and the gestures that change them. No looks. */

import { patching } from './patching.svelte.js';
import { connections, modules } from '$lib/store/rack.svelte.js';
import type { Point } from './cable.js';
import { CELL, type Placed } from './grid.js';

/** Normally the furthest out you can zoom. A patch too big for that gets more. */
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2;
const WHEEL_STEP = 1.1;
/** Two taps closer together than this, in ms, are a double tap. */
const DOUBLE_TAP = 300;
/** Wall left showing around whatever is in view, in rack pixels. */
const MARGIN = CELL / 3;
/** Below this, knobs are too small to turn and strings too close to play. */
const PLAYABLE = 0.5;
/** A view whose shorter side is under this many pixels is a phone's. */
const PHONE = 560;
/** How close to come to a machine too wide to fit at a playable size. */
const CLOSE = 0.85;
/** How long the view takes to travel somewhere, in ms. */
export const GLIDE = 320;

/** A finger on the screen, in pixels from the viewport's top left corner. */
export interface Finger extends Point {
  id: number;
}

interface Box { left: number; top: number; right: number; bottom: number }

let zoom = $state(1);
let x = $state(MARGIN);
let y = $state(MARGIN);
let gliding = $state(false);
/** True while everything is in view because someone asked for that. */
let overview = $state(false);
/** The machine last seen close up. */
let lastLook = $state<string | null>(null);
let viewport = $state({ width: 0, height: 0 });
let minZoom = MIN_ZOOM;

let landed: ReturnType<typeof setTimeout> | undefined;
let pinch: { distance: number; zoom: number; middle: Point } | null = null;
let pan: { finger: Finger; from: Point } | null = null;
let lastTap: { at: number; on: string | null } = { at: 0, on: null };

const distance = ([a, b]: Finger[]) => Math.hypot(a.x - b.x, a.y - b.y);

/** Zoom while the point under `at` stays where it is. */
function zoomTo(next: number, at: Point): void {
  arrive();
  overview = false;
  next = Math.max(minZoom, Math.min(MAX_ZOOM, next));
  x = at.x - (at.x - x) * (next / zoom);
  y = at.y - (at.y - y) * (next / zoom);
  zoom = next;
}

/** A hand on the wall stops any travelling at once. */
function arrive(): void {
  clearTimeout(landed);
  gliding = false;
}

function glide(): void {
  clearTimeout(landed);
  gliding = true;
  landed = setTimeout(() => { gliding = false; }, GLIDE);
}

function around(placed: Placed[]): Box {
  return {
    left: CELL * Math.min(...placed.map((m) => m.position.x)) - MARGIN,
    top: CELL * Math.min(...placed.map((m) => m.position.y)) - MARGIN,
    right: CELL * Math.max(...placed.map((m) => m.position.x + m.size.w)) + MARGIN,
    bottom: CELL * Math.max(...placed.map((m) => m.position.y + m.size.h)) + MARGIN,
  };
}

const zoomToFit = (box: Box) =>
  Math.min(1, viewport.width / (box.right - box.left), viewport.height / (box.bottom - box.top));

/** The box that holds every module and peg in use, with room for the cables beneath the lowest. */
function wall(): Box {
  const box = around(modules.value);
  const pegs = connections.value.flatMap((c) => c.pegs ?? []);
  return {
    ...box,
    left: Math.min(box.left, ...pegs.map((p) => p.x * CELL - MARGIN)),
    bottom: box.bottom + CELL / 2,
  };
}

/** Centre a box, or start from its left edge when it is wider than the view. */
function centre(box: Box, at: number): void {
  const width = (box.right - box.left) * at;
  const height = (box.bottom - box.top) * at;
  zoom = at;
  x = Math.max(0, (viewport.width - width) / 2) - box.left * at;
  y = Math.max(0, (viewport.height - height) / 2) - box.top * at;
}

const ready = () => modules.value.length > 0 && viewport.width > 0 && viewport.height > 0;

export const view = {
  /** 1 is 100%. */
  get zoom() { return zoom; },
  /** Where the rack's origin is, in viewport pixels. */
  get x() { return x; },
  get y() { return y; },
  /** True while the view travels by itself, so it can be drawn as one movement. */
  get gliding() { return gliding; },

  get overview() { return overview; },
  /** The machine to go back to from the whole wall. */
  get lastLook() { return modules.value.find((m) => m.id === lastLook) ?? null; },
  /** Whether this is a phone, and the whole wall is too small to play on it. */
  get cramped() {
    return ready() && Math.min(viewport.width, viewport.height) < PHONE && zoomToFit(wall()) < PLAYABLE;
  },
  /** Whether a phone is so far back that its controls are too small for a finger. */
  get far() { return zoom < PLAYABLE && view.cramped; },

  /** Back to 100%, at the top left. */
  reset(): void {
    arrive();
    overview = false;
    lastLook = null;
    zoom = 1;
    x = y = MARGIN;
  },

  /** The size of the element the rack is seen through, in pixels. */
  resize(width: number, height: number): void {
    viewport = { width, height };
  },

  /** Zoom and pan so every module is in view, but no closer than 100%. Resets if there are none. */
  showAll(): void {
    if (!ready()) return view.reset();
    const box = wall();
    const at = zoomToFit(box);
    minZoom = Math.min(MIN_ZOOM, at);
    centre(box, at);
    overview = true;
    glide();
  },

  /** Come close enough to one machine to play it. */
  lookAt(moduleId: string): void {
    const module = modules.value.find((m) => m.id === moduleId);
    if (!module || !ready()) return;
    const box = around([module]);
    const fit = zoomToFit(box);
    centre(box, fit < PLAYABLE ? CLOSE : fit);
    // On a tall screen keep it near the top, so the machines below it show too
    y = Math.min(y, MARGIN - box.top * zoom);
    overview = false;
    lastLook = moduleId;
    glide();
  },

  /**
   * What to see when a rack opens: all of it, or on a small screen the
   * instrument, which is the first source that nothing else plays.
   */
  open(): void {
    lastLook = null;
    view.showAll();
    if (!view.cramped) return;
    const instrument = modules.value.find(({ manifest: m }) => m.category === 'source' && !m.inputs.length);
    if (!instrument) return;
    view.lookAt(instrument.id);
    arrive(); // it opens there, rather than travelling
  },

  /** Slide just far enough to bring a module into view. */
  reveal(moduleId: string): void {
    const module = modules.value.find((m) => m.id === moduleId);
    if (!module || !ready()) return;
    const box = around([module]);
    if (zoomToFit(box) < zoom) return view.lookAt(moduleId);
    const nudge = (from: number, low: number, high: number, size: number) =>
      Math.max(-low * zoom, Math.min(size - high * zoom, from));
    x = nudge(x, box.left, box.right, viewport.width);
    y = nudge(y, box.top, box.bottom, viewport.height);
    glide();
  },

  wheel(deltaY: number, at: Point): void {
    zoomTo(deltaY < 0 ? zoom * WHEEL_STEP : zoom / WHEEL_STEP, at);
  },

  /**
   * A finger or mouse landed on the wall or a machine's paint, not on a control.
   * One slides the wall; two zoom it. Two quick taps on a machine come closer to
   * it, and on the bare wall show everything.
   */
  touchStart(fingers: Finger[], on: string | null = null): void {
    if (fingers.length === 2) {
      pinch = { distance: distance(fingers), zoom, middle: middleOf(fingers) };
      pan = null;
    } else if (fingers.length === 1) {
      pinch = null;
      const at = Date.now();
      if (at - lastTap.at < DOUBLE_TAP && lastTap.on === on && !patching.selected) {
        if (on) view.lookAt(on);
        else view.showAll();
        lastTap = { at: 0, on: null };
      } else {
        lastTap = { at, on };
      }
      pan = { finger: fingers[0], from: { x, y } };
    }
  },

  touchMove(fingers: Finger[]): void {
    if (fingers.length === 2 && pinch) {
      // Two fingers carry the wall along as they zoom
      const middle = middleOf(fingers);
      x += middle.x - pinch.middle.x;
      y += middle.y - pinch.middle.y;
      pinch.middle = middle;
      zoomTo(pinch.zoom * (distance(fingers) / pinch.distance), middle);
    } else if (fingers.length === 1 && pan && fingers[0].id === pan.finger.id) {
      const dx = fingers[0].x - pan.finger.x;
      const dy = fingers[0].y - pan.finger.y;
      if (!dx && !dy) return;
      arrive();
      lastTap.at = 0; // a slide isn't half of a double tap
      x = pan.from.x + dx;
      y = pan.from.y + dy;
    }
  },

  /** A finger lifted. `fingers` are those still down. */
  touchEnd(fingers: Finger[]): void {
    if (fingers.length < 2) pinch = null;
    if (fingers.length === 0) pan = null;
  },
};

function middleOf([a, b]: Finger[]): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
