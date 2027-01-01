import { Notches } from '$lib/rack/selecting.js';

/**
 * The mouse wheel turns a control only when the scroll began on it. One that began
 * on the wall keeps zooming, and one that began on the page keeps scrolling it,
 * whatever passes under the pointer.
 */
let began: EventTarget | null = null;
let last = -Infinity;
const noteBurst = (e: WheelEvent) => {
  if (e.timeStamp - last > 220) began = e.target;
  last = e.timeStamp;
};

/** Tells how many settings each scroll goes: up is more. */
export function scrolls(node: HTMLElement, step: (by: number) => void) {
  const notches = new Notches();
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || !node.contains(began as Node)) return; // a pinch on a trackpad zooms
    e.preventDefault();
    e.stopPropagation();
    const by = notches.add(e.deltaY || e.deltaX, e.timeStamp);
    if (by) step(by);
  };
  window.addEventListener('wheel', noteBurst, { capture: true, passive: true }); // one listener, however often it's added
  node.addEventListener('wheel', wheel, { passive: false });
  return {
    update: (next: (by: number) => void) => { step = next; },
    destroy: () => node.removeEventListener('wheel', wheel),
  };
}
