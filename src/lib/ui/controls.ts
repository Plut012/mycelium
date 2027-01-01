/**
 * Whatever answers the pointer itself. A hand here doesn't pick cables, slide the
 * wall or lift a machine. Plain elements opt in with `data-control`.
 */
const CONTROLS = [
  'button', 'input', 'select', 'textarea', 'a',
  '[role="button"]', '[role="slider"]', '[role="switch"]', '[role="application"]',
  '[data-control]',
].join(',');

/** Controls a finger stays on, so other fingers mustn't zoom or slide the wall. */
const HELD = '[role="slider"], [role="switch"], [role="application"]';

const closest = (target: EventTarget | null, selector: string) =>
  target instanceof Element ? target.closest<HTMLElement>(selector) : null;

/** The control an event landed on, if any. */
export const controlAt = (target: EventTarget | null) => closest(target, CONTROLS);

/** The same, but only if it's one that is held while it's used. */
export const heldControlAt = (target: EventTarget | null) => closest(target, HELD);

/** Whether pulling here moves the machine: its paint, or an old panel's title. */
export function isHandle(target: EventTarget | null): boolean {
  return closest(target, `${CONTROLS}, [data-drag-handle]`)?.hasAttribute('data-drag-handle') ?? false;
}
