/**
 * Connects the browser's pointer, touch and wheel events to the wall's behaviour.
 * One place decides what a press landed on: a jack, a cable, a machine's paint or the
 * bare wall. Nothing here depends on how anything looks, so a new design keeps this
 * file and applies the same actions to its own elements.
 */

import { CABLE_REACH } from '$lib/rack/cable.js';
import { drawers } from '$lib/rack/drawers.svelte.js';
import { CELL } from '$lib/rack/grid.js';
import { hands } from '$lib/rack/hands.svelte.js';
import { moving } from '$lib/rack/moving.svelte.js';
import { patching } from '$lib/rack/patching.svelte.js';
import { pressing, type Pointer } from '$lib/rack/pressing.js';
import { pressRackKey } from '$lib/rack/shortcuts.js';
import { view, type Finger } from '$lib/rack/view.svelte.js';
import { controlAt, heldControlAt, isHandle, isPlayed, isText, jackAt, machineAt } from './controls.js';

/** A right click is never an accident, so it reaches a little further. */
const RIGHT_REACH = 14;

const APPLE = /Mac|iP(hone|ad)/.test(navigator.platform);
const isRightClick = (e: MouseEvent) => e.button === 2 || (APPLE && e.button === 0 && e.ctrlKey);

/** Attach several listeners, and return what removes them all. */
function listen(node: HTMLElement | Window, handlers: Record<string, (e: any) => void>, capture = false) {
  // Not passive, so wheel and touchmove can stop the page from moving too
  for (const [type, fn] of Object.entries(handlers)) node.addEventListener(type, fn, { passive: false, capture });
  return () => {
    for (const [type, fn] of Object.entries(handlers)) node.removeEventListener(type, fn, { capture });
  };
}

let wall: HTMLElement | null = null;
/** What the last press was made with. */
let lastType = '';

function onWall({ clientX, clientY }: { clientX: number; clientY: number }) {
  const box = wall?.getBoundingClientRect();
  return { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) };
}

const pointerOf = (e: PointerEvent): Pointer => ({ id: e.pointerId, touch: e.pointerType !== 'mouse', ...onWall(e) });

/** Give something the keyboard, without the browser scrolling to it. */
const focus = (el: HTMLElement | SVGElement | null) => el?.focus({ preventScroll: true });

/** While something is carried to an edge, the wall slides along under it. */
let last = { x: 0, y: 0 };
let frame = 0;
function slideAlong(before = performance.now()) {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame((now) => {
    if (!pressing.carrying) return;
    pressing.slide(last, Math.min(0.05, (now - before) / 1000));
    slideAlong(now);
  });
}

/** Everything hands do on the wall. For the element it is seen through. */
export function wallGestures(node: HTMLElement) {
  wall = node;
  const fingers = (e: TouchEvent): Finger[] =>
    Array.from(e.touches, (t) => ({ id: t.identifier, ...onWall(t) }));
  /** While a finger turns a knob or plays, other fingers don't move the wall. */
  const busy = (e: TouchEvent) => pressing.carrying || Array.from(e.touches).some((t) => heldControlAt(t.target));

  const measure = () => view.resize(node.clientWidth, node.clientHeight);
  const size = new ResizeObserver(measure);
  size.observe(node);
  measure();

  /** A mouse slides the wall by any bare part of it. */
  const MOUSE = -1;
  let sliding = false;

  function down(e: PointerEvent) {
    const jack = jackAt(e.target);
    const control = controlAt(e.target);
    if (control && !jack) return;
    const pointer = pointerOf(e);
    const mouse = e.pointerType === 'mouse';
    const middle = mouse && e.button === 1;
    if (e.button !== 0 && !middle) return;
    e.preventDefault();
    drawers.close();
    patching.closeTray();
    node.setPointerCapture(e.pointerId);

    if (jack) {
      focus(e.target as HTMLElement);
      pressing.start(pointer, { take: () => patching.takeFrom(jack), tap: () => patching.clickJack(jack) });
      return;
    }
    // Carrying a cable from one click to the next, a click anywhere else puts it down
    const putDown = patching.held?.by === 'click' ? () => { patching.moveTo(pointer); patching.letGo(); } : undefined;
    const cable = !middle && !putDown && patching.cableNear(pointer, CABLE_REACH);
    const machine = machineAt(e.target);
    if (cable) {
      pressing.start(pointer, {
        take: (at) => patching.takeCable(cable, at),
        tap: () => focus(node.querySelector<SVGElement>(`[data-cable-id="${cable}"]`)),
        waits: true,
      });
    } else if (machine && !middle && !putDown && isHandle(e.target)) {
      focus(machine);
      pressing.start(pointer, { take: (at) => moving.lift(machine.dataset.moduleId!, at), waits: true });
    } else {
      (document.activeElement as HTMLElement | null)?.blur?.();
      pressing.start(pointer, { tap: putDown });
      if (!mouse) return; // a finger slides the wall with touch events, as two of them can pinch
      sliding = true;
      view.touchStart([{ id: MOUSE, x: pointer.x, y: pointer.y }]);
    }
  }

  const unlisten = [
    listen(node, {
      wheel(e: WheelEvent) {
        e.preventDefault();
        view.wheel(e.deltaY, onWall(e));
      },
      touchstart(e: TouchEvent) {
        if (busy(e) || (e.touches.length === 1 && controlAt(e.target))) return;
        view.touchStart(fingers(e), machineAt(e.target)?.dataset.moduleId ?? null);
      },
      touchmove(e: TouchEvent) {
        e.preventDefault();
        if (!busy(e)) view.touchMove(fingers(e));
      },
      touchend: (e: TouchEvent) => view.touchEnd(fingers(e)),
      touchcancel: (e: TouchEvent) => view.touchEnd(fingers(e)),
      pointerdown: down,
      // Keys press buttons by clicking them. Other clicks have been dealt with.
      click(e: MouseEvent) {
        const jack = jackAt(e.target);
        if (e.detail || !jack) return;
        const from = patching.positionOf(jack);
        const same = patching.held && !patching.held.pulled && patching.answer(jack) === undefined;
        if (same) return patching.offer({ port: jack });
        if (from) patching.moveTo(view.fromRack({ x: from.x + 50, y: from.y + 70 }));
        patching.clickJack(jack);
      },
      // The keyboard can reach what is out of view
      focusin(e: FocusEvent) {
        const machine = machineAt(e.target)?.dataset.moduleId;
        if (machine && (e.target as Element).matches(':focus-visible')) view.reveal(machine);
      },
      scroll() { node.scrollTo(0, 0); },
    }),
    // Before the controls hear of it
    listen(node, {
      pointerdown(e: PointerEvent) {
        lastType = e.pointerType;
        if (isRightClick(e)) return e.stopPropagation(); // it's for cables, not for knobs
        const control = controlAt(e.target);
        if (!control || control.matches('[data-port-jack]')) return;
        const held = heldControlAt(e.target);
        const box = held?.getBoundingClientRect();
        const from = box && view.toRack(onWall({ clientX: box.left, clientY: box.top }));
        const to = box && view.toRack(onWall({ clientX: box.right, clientY: box.bottom }));
        hands.press(e.pointerId, from && to ? { left: from.x, top: from.y, right: to.x, bottom: to.y } : null, !isPlayed(control));
      },
    }, true),
    listen(window, {
      pointermove(e: PointerEvent) {
        last = onWall(e);
        if (patching.held?.by === 'click') patching.moveTo(last);
        const carried = pressing.carrying;
        pressing.move(pointerOf(e));
        if (pressing.carrying && !carried) slideAlong();
        if (sliding && e.pointerType === 'mouse') view.touchMove([{ id: MOUSE, ...last }]);
        const free = e.pointerType === 'mouse' && !e.buttons && node.contains(e.target as Node) && !controlAt(e.target);
        patching.hover(free ? last : null, CABLE_REACH);
      },
      pointerup(e: PointerEvent) {
        hands.lift(e.pointerId);
        pressing.end(pointerOf(e));
        if (sliding && e.pointerType === 'mouse') {
          sliding = false;
          view.touchEnd([]);
        }
      },
      pointercancel(e: PointerEvent) {
        hands.lift(e.pointerId);
        pressing.cancel(e.pointerId);
      },
      keydown(e: KeyboardEvent) {
        const target = e.target as HTMLElement;
        const used = pressRackKey(e, {
          own: isText(target) || !!document.querySelector('[data-play-view]'),
          machine: target.matches?.('[data-module-id]:not([data-port-jack])') ? target.dataset.moduleId : undefined,
          cable: target.dataset?.cableId,
        });
        if (used) e.preventDefault();
      },
    }),
  ];
  return {
    destroy() {
      wall = null;
      size.disconnect();
      unlisten.forEach((stop) => stop());
    },
  };
}

/** Taking machines out of the drawers, each marked `data-machine` with its type and drawn at a scale. */
export function drawerGestures(node: HTMLElement) {
  return {
    destroy: listen(node, {
      pointerdown(e: PointerEvent) {
        const machine = (e.target as Element).closest<HTMLElement>('[data-machine]');
        if (!machine || e.button !== 0) return;
        const { machine: type, scale } = machine.dataset;
        const box = machine.getBoundingClientRect();
        const cell = CELL * Number(scale);
        const hold = { x: (e.clientX - box.left) / cell, y: (e.clientY - box.top) / cell };
        node.setPointerCapture(e.pointerId);
        pressing.start(pointerOf(e), { take: (at) => moving.take(type!, hold, at), tap: () => moving.hang(type!) });
      },
    }),
  };
}

/** No browser menu here. A right click on a cable unplugs it instead. */
export function rightClicks(node: HTMLElement) {
  return {
    destroy: listen(node, {
      contextmenu(e: MouseEvent) {
        if (isText(e.target)) return;
        e.preventDefault();
        // A long press and the menu key ask for this too, and mean something else
        if (lastType !== 'mouse' || !(e.button === 2 || APPLE) || !wall?.contains(e.target as Node)) return;
        if (patching.held) return patching.cancel();
        const cable = patching.cableNear(onWall(e), RIGHT_REACH);
        if (cable) patching.unplug(cable);
      },
    }),
  };
}
