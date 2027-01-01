/** How the wall is seen: zoom and pan, and the gestures that change them. No looks. */

import { connections, modules } from '$lib/store/rack.svelte.js';
import type { ModuleInstance } from '$lib/engine/Rack.js';
import type { Point } from './cable.js';
import { drawers } from './drawers.svelte.js';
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
/** What was in view before that, to come back to. `on` is the machine, if it was one. */
let before = $state.raw<{ zoom: number; x: number; y: number; on: string | null } | null>(null);
/** The machine seen close up. */
let looking: string | null = null;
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
  looking = null;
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

/** How much of the height an open drawer leaves. */
const room = () => viewport.height - (drawers.open ? drawers.reach : 0);

const zoomToFit = (box: Box, height = viewport.height) =>
  Math.min(1, viewport.width / (box.right - box.left), height / (box.bottom - box.top));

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
  y = Math.max(0, (room() - height) / 2) - box.top * at;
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

  get height() { return viewport.height; },
  /** The middle of what can be seen, in viewport pixels. */
  get middle(): Point { return { x: viewport.width / 2, y: room() / 2 }; },
  toRack: (at: Point): Point => ({ x: (at.x - x) / zoom, y: (at.y - y) / zoom }),
  fromRack: (at: Point): Point => ({ x: at.x * zoom + x, y: at.y * zoom + y }),

  get overview() { return overview; },
  /** The machine that `wholeWall` would go back to, if it was one. */
  get cameFrom(): ModuleInstance | null { return modules.value.find((m) => m.id === before?.on) ?? null; },
  /** Whether this is a phone, and the whole wall is too small to play on it. */
  get cramped(): boolean {
    return ready() && Math.min(viewport.width, viewport.height) < PHONE && zoomToFit(wall()) < PLAYABLE;
  },
  /** Whether a phone is so far back that its controls are too small for a finger. */
  get far(): boolean { return zoom < PLAYABLE && view.cramped; },

  /** Back to 100%, at the top left. */
  reset(): void {
    arrive();
    overview = false;
    looking = before = null;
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
    const at = zoomToFit(box, room());
    minZoom = Math.min(MIN_ZOOM, at);
    if (!overview) before = { zoom, x, y, on: looking };
    centre(box, at);
    // Nowhere much to go back to, if it all but showed everything already
    if (before && !before.on && Math.abs(before.zoom / at - 1) < 0.05 && Math.hypot(before.x - x, before.y - y) < 40) before = null;
    overview = true;
    looking = null;
    glide();
  },

  /** Show everything, or if it already does, go back. `at` is where to come closer if there's nothing to go back to. */
  wholeWall(at?: Point): void {
    if (!overview || !ready()) return view.showAll();
    const back = before;
    if (view.cameFrom) return view.lookAt(view.cameFrom.id);
    zoomTo(back?.zoom ?? 1, at ?? view.middle);
    if (back) ({ x, y } = back);
    glide();
  },

  /** Come close enough to one machine to play it. */
  lookAt(moduleId: string): void {
    const module = modules.value.find((m) => m.id === moduleId);
    if (!module || !ready()) return;
    const box = around([module]);
    const fit = zoomToFit(box, room());
    centre(box, fit < PLAYABLE ? CLOSE : fit);
    // On a tall screen keep it near the top, so the machines below it show too
    y = Math.min(y, MARGIN - box.top * zoom);
    overview = false;
    looking = moduleId;
    glide();
  },

  /**
   * What to see when a rack opens: all of it, or on a small screen the
   * instrument, which is the first source that nothing else plays.
   */
  open(): void {
    looking = null;
    view.showAll();
    before = null;
    arrive(); // it opens there, rather than travelling
    if (!view.cramped) return;
    const instrument = modules.value.find(({ manifest: m }) => m.category === 'source' && !m.inputs.length);
    if (!instrument) return;
    view.lookAt(instrument.id);
    arrive();
  },

  /** Slide just far enough to bring a module into view. */
  reveal(moduleId: string): void {
    const module = modules.value.find((m) => m.id === moduleId);
    if (!module || !ready()) return;
    const box = around([module]);
    if (zoomToFit(box, room()) < zoom) return view.lookAt(moduleId);
    const nudge = (from: number, low: number, high: number, size: number) =>
      Math.max(-low * zoom, Math.min(size - high * zoom, from));
    const to = { x: nudge(x, box.left, box.right, viewport.width), y: nudge(y, box.top, box.bottom, room()) };
    if (to.x === x && to.y === y) return;
    view.slide({ x: to.x - x, y: to.y - y });
    glide();
  },

  /** Move what is in view by some pixels. */
  slide(by: Point): void {
    arrive();
    overview = false;
    x += by.x;
    y += by.y;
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
      if (at - lastTap.at < DOUBLE_TAP && lastTap.on === on) {
        if (on) view.lookAt(on);
        else view.wholeWall(fingers[0]);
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
      lastTap.at = 0; // a slide isn't half of a double tap
      view.slide({ x: pan.from.x + dx - x, y: pan.from.y + dy - y });
    }
  },

  /** A finger lifted. `fingers` are those still down. */
  touchEnd(fingers: Finger[]): void {
    if (fingers.length < 2) pinch = null;
    if (fingers.length === 0) pan = null;
  },
};

/** How close to the edge a hand makes the wall slide along, in pixels, and how fast, in pixels a second. */
const EDGE = 44;
const EDGE_SPEED = 620;

/** How fast the wall should slide while a hand holds something near its edge, to reach what's beyond. */
export function edgePull(at: Point): Point {
  const along = (p: number, size: number) => {
    if (p < EDGE) return Math.min(1, (EDGE - p) / EDGE);
    return p > size - EDGE ? -Math.min(1, (p - size + EDGE) / EDGE) : 0;
  };
  // Below the wall are the drawers, and a hand there is after those
  return at.y > viewport.height ? { x: 0, y: 0 } : { x: EDGE_SPEED * along(at.x, viewport.width), y: EDGE_SPEED * along(at.y, viewport.height) };
}

function middleOf([a, b]: Finger[]): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
