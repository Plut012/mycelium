import type { Feel } from '$lib/rack/motion.js';
import { leaning, settingAt } from '$lib/rack/selecting.js';
import { keyTurn, Turn } from '$lib/rack/turning.js';
import { knock, Moving } from './moving.svelte.js';

interface Parts {
  /** How many settings there are, and which it is in. */
  count: () => number;
  now: () => number;
  feel: Feel;
  /** How hard it lands in each, in ms. */
  heft: number;
  /** How far to drag through them all, in pixels. */
  sweep: () => number;
  /** A press that went nowhere: the setting it asks for, if any. */
  pressed: (e: PointerEvent) => number | null;
  onChange: (setting: number) => void;
}

/** A knob or wheel that only rests on its settings, whatever turns it. */
export class Settling {
  private pointer: Moving;
  private turn = new Turn();
  private moved = false;
  /** Whether a hand is on it. */
  held = $state(false);

  constructor(private parts: Parts) {
    this.pointer = new Moving(parts.now, parts.feel);
    $effect(() => this.pointer.send(parts.now()));
  }

  /** Where it is drawn, counted in settings. */
  get at(): number { return this.pointer.at; }

  set(setting: number): void {
    const next = Math.max(0, Math.min(this.parts.count() - 1, setting));
    if (next === this.parts.now()) return;
    knock(this.parts.heft);
    this.parts.onChange(next);
  }
  by = (steps: number): void => this.set(this.parts.now() + steps);

  /** For the element with the role. */
  readonly handlers = {
    onpointerdown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      this.turn.start(e, this.parts.now());
      this.held = true;
      this.moved = false;
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    },
    onpointermove: (e: PointerEvent) => {
      const now = this.parts.now();
      const at = this.turn.move(e, 0, this.parts.count() - 1, this.parts.sweep());
      if (at === null) return;
      if (Math.abs(at - now) > 0.2) this.moved = true;
      const next = settingAt(at, now);
      this.pointer.send(leaning(at, next));
      this.set(next);
    },
    onpointerup: (e: PointerEvent) => this.end(e),
    onpointercancel: (e: PointerEvent) => this.end(e),
    onkeydown: (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const last = this.parts.count() - 1;
      const next = keyTurn(e.key, this.parts.now() / last, 1 / last);
      if (next === null) return;
      this.set(Math.round(next * last));
      e.preventDefault();
    },
  };

  private end(e: PointerEvent): void {
    if (!this.turn.end(e)) return;
    this.held = false;
    this.pointer.send(this.parts.now());
    const asked = this.moved || e.type !== 'pointerup' ? null : this.parts.pressed(e);
    if (asked !== null) this.set(asked);
  }
}
