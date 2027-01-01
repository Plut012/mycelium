import type { Feel } from '$lib/rack/motion.js';
import { Throw } from '$lib/rack/throwing.js';
import { knock, Moving } from './moving.svelte.js';

/** An arm that is thrown: by a tap, by a drag past its middle, or from the keyboard. */
export class Thrown {
  private arm: Moving;
  private hand = new Throw();

  /** `travel` is how far its end moves from the middle, in pixels; `heft` how hard it lands, in ms. */
  constructor(private on: () => boolean, feel: Feel, private travel: number, private heft: number, private onChange: (on: boolean) => void) {
    this.arm = new Moving(() => (on() ? 1 : -1), feel);
    $effect(() => this.arm.send(on() ? 1 : -1));
  }

  /** 1 is up and on, -1 is down and off. */
  get at(): number { return this.arm.at; }

  private go = () => {
    knock(this.heft);
    this.onChange(!this.on());
  };

  /** For the element with the role. */
  readonly handlers = {
    onpointerdown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      this.hand.start(e.pointerId, e.clientY, this.arm.at);
    },
    onpointermove: (e: PointerEvent) => {
      const el = e.currentTarget as HTMLElement;
      const scale = el.getBoundingClientRect().height / el.offsetHeight || 1; // the wall may be zoomed
      const at = this.hand.move(e.pointerId, e.clientY, this.on(), this.travel * scale);
      if (at === 'over') this.go();
      else if (at !== null) this.arm.place(at);
    },
    onpointerup: (e: PointerEvent) => this.end(e),
    onpointercancel: (e: PointerEvent) => this.end(e, true),
    onkeydown: (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      this.go();
    },
  };

  private end(e: PointerEvent, cancelled = false) {
    const how = this.hand.end(e.pointerId, cancelled);
    if (how === 'tap') this.go();
    else if (how === 'back') this.arm.send(this.on() ? 1 : -1);
  }
}
