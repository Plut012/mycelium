/**
 * Connects the browser's wheel, touch and pointer events to the rack's
 * behaviour. Nothing here depends on how anything looks, so a new design keeps
 * this file and applies the same actions to its own elements.
 */

import { moving } from '$lib/rack/moving.svelte.js';
import { view, type Finger } from '$lib/rack/view.svelte.js';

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

  /** While a finger turns a knob or treadle, other fingers don't move the rack. */
  const turning = (e: TouchEvent) =>
    Array.from(e.touches).some((t) => (t.target as Element).closest('[role="slider"]'));

  const size = new ResizeObserver(() => view.resize(node.clientWidth, node.clientHeight));
  size.observe(node);

  const unlisten = listen(node, {
    wheel(e: WheelEvent) {
      e.preventDefault();
      view.wheel(e.deltaY, local(e.clientX, e.clientY));
    },
    touchstart(e: TouchEvent) {
      if (turning(e)) return;
      const onRack = !(e.target as Element).closest('[data-module-id], button');
      view.touchStart(fingers(e), onRack);
    },
    touchmove(e: TouchEvent) {
      e.preventDefault();
      if (!turning(e)) view.touchMove(fingers(e));
    },
    touchend: (e: TouchEvent) => view.touchEnd(fingers(e)),
    touchcancel: (e: TouchEvent) => view.touchEnd(fingers(e)),
  });
  return {
    destroy() {
      size.disconnect();
      unlisten();
    },
  };
}

/** Drag a module by any part of it marked `data-drag-handle`. */
export function moduleDrag(node: HTMLElement, moduleId: string) {
  const destroy = listen(node, {
    pointerdown(e: PointerEvent) {
      if (!(e.target as Element).closest('[data-drag-handle]')) return;
      e.preventDefault();
      node.setPointerCapture(e.pointerId);
      moving.start(e, moduleId);
    },
    pointermove: (e: PointerEvent) => moving.move(e),
    pointerup: (e: PointerEvent) => moving.drop(e),
    pointercancel: (e: PointerEvent) => moving.cancel(e),
  });
  return { destroy };
}
