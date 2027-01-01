/**
 * Connects the browser's wheel, touch and pointer events to the rack's
 * behaviour. Nothing here depends on how anything looks, so a new design keeps
 * this file and applies the same actions to its own elements.
 */

import { moving } from '$lib/rack/moving.svelte.js';
import { view, type Finger } from '$lib/rack/view.svelte.js';
import { controlAt, heldControlAt, isHandle } from './controls.js';

/** Attach several listeners, and return what removes them all. */
function listen(node: HTMLElement, handlers: Record<string, (e: any) => void>) {
  // Not passive, so wheel and touchmove can stop the page from moving too
  for (const [type, fn] of Object.entries(handlers)) node.addEventListener(type, fn, { passive: false });
  return () => {
    for (const [type, fn] of Object.entries(handlers)) node.removeEventListener(type, fn);
  };
}

/** Zoom and pan. For the element the rack is seen through. */
export function viewGestures(node: HTMLElement) {
  const local = (clientX: number, clientY: number) => {
    const box = node.getBoundingClientRect();
    return { x: clientX - box.left, y: clientY - box.top };
  };
  const fingers = (e: TouchEvent): Finger[] =>
    Array.from(e.touches, (t) => ({ id: t.identifier, ...local(t.clientX, t.clientY) }));

  /** While a finger turns a knob or plays, other fingers don't move the wall. */
  const busy = (e: TouchEvent) => Array.from(e.touches).some((t) => heldControlAt(t.target));
  /** The machine under an event, or null on the bare wall. */
  const machineAt = (e: Event) =>
    (e.target as Element).closest<HTMLElement>('[data-module-id]')?.dataset.moduleId ?? null;

  const measure = () => view.resize(node.clientWidth, node.clientHeight);
  const size = new ResizeObserver(measure);
  size.observe(node);
  measure();

  /** A mouse slides the wall by any bare part of it. */
  const MOUSE = -1;
  let sliding = false;
  const mouse = (e: PointerEvent) => [{ id: MOUSE, ...local(e.clientX, e.clientY) }];

  const unlisten = listen(node, {
    wheel(e: WheelEvent) {
      e.preventDefault();
      view.wheel(e.deltaY, local(e.clientX, e.clientY));
    },
    touchstart(e: TouchEvent) {
      if (busy(e) || (e.touches.length === 1 && controlAt(e.target))) return;
      view.touchStart(fingers(e), machineAt(e));
    },
    touchmove(e: TouchEvent) {
      e.preventDefault();
      if (!busy(e) && !moving.current) view.touchMove(fingers(e));
    },
    touchend: (e: TouchEvent) => view.touchEnd(fingers(e)),
    touchcancel: (e: TouchEvent) => view.touchEnd(fingers(e)),
    pointerdown(e: PointerEvent) {
      const bare = !controlAt(e.target) && !machineAt(e);
      if (e.pointerType !== 'mouse' || (e.button !== 1 && !(e.button === 0 && bare))) return;
      e.preventDefault();
      sliding = true;
      node.setPointerCapture(e.pointerId);
      view.touchStart(mouse(e));
    },
    pointermove(e: PointerEvent) { if (sliding) view.touchMove(mouse(e)); },
    pointerup(e: PointerEvent) { if (sliding && e.pointerType === 'mouse') { sliding = false; view.touchEnd([]); } },
  });
  return {
    destroy() {
      size.disconnect();
      unlisten();
    },
  };
}

/** Lift a module by any part of it marked `data-drag-handle`. */
export function moduleDrag(node: HTMLElement, moduleId: string) {
  const destroy = listen(node, {
    pointerdown(e: PointerEvent) {
      if (e.button !== 0 || !isHandle(e.target)) return;
      e.preventDefault();
      node.setPointerCapture(e.pointerId);
      moving.press(e, moduleId);
    },
    // Holding a finger still would open a menu over the machine being lifted
    contextmenu(e: Event) { if (isHandle(e.target) && moving.current) e.preventDefault(); },
    pointermove: (e: PointerEvent) => moving.move(e),
    pointerup: (e: PointerEvent) => moving.drop(e),
    pointercancel: (e: PointerEvent) => moving.cancel(e),
  });
  return { destroy };
}
