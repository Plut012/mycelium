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
/** Surfaces that are played rather than set. */
const PLAYED = '[role="application"], [data-control]';

const closest = (target: EventTarget | null, selector: string) =>
  target instanceof Element ? target.closest<HTMLElement>(selector) : null;

/** The control an event landed on, if any. */
export const controlAt = (target: EventTarget | null) => closest(target, CONTROLS);

/** The same, but only if it's one that is held while it's used. */
export const heldControlAt = (target: EventTarget | null) => closest(target, HELD);

/** Whether a control is played, not turned. */
export const isPlayed = (control: HTMLElement) => control.matches(PLAYED);

/** Whether pulling here moves the machine: its paint, and nothing on it. */
export function isHandle(target: EventTarget | null): boolean {
  return closest(target, `${CONTROLS}, [data-drag-handle]`)?.hasAttribute('data-drag-handle') ?? false;
}

/** The jack an event landed on, if any. */
export function jackAt(target: EventTarget | null) {
  const { moduleId, portId } = closest(target, '[data-port-jack]')?.dataset ?? {};
  return moduleId && portId ? { moduleId, portId } : null;
}

export const machineAt = (target: EventTarget | null) => closest(target, '[data-module-id]:not([data-port-jack])');

/** A text field, which keeps its own menu, keys and undo. */
export const isText = (target: EventTarget | null) => !!closest(target, 'input, textarea, select, [contenteditable]');
