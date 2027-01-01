/** Throwing a switch by hand: it follows, and past the middle it throws itself. No looks. */

export class Throw {
  private held: { id: number; y: number; from: number; moved: boolean } | null = null;

  /** `at` is where the arm is: 1 is up and on, -1 is down and off. */
  start(id: number, y: number, at: number): void {
    this.held = { id, y, from: at, moved: false };
  }

  /**
   * Where the hand has the arm now, or `over` once it's past the middle and out of the
   * hand. Null if nothing is being moved. `travel` is the pixels from the middle to an end.
   */
  move(id: number, y: number, on: boolean, travel: number): number | 'over' | null {
    const { held } = this;
    if (held?.id !== id) return null;
    if (Math.abs(y - held.y) > 4) held.moved = true;
    if (!held.moved) return null;
    const at = Math.max(-1, Math.min(1, held.from - (y - held.y) / travel));
    if (on ? at >= 0 : at <= 0) return at;
    this.held = null;
    return 'over';
  }

  /** A press that never moved is a `tap`, and throws it. Let go too early, it falls `back`. */
  end(id: number, cancelled = false): 'tap' | 'back' | null {
    const { held } = this;
    if (held?.id !== id) return null;
    this.held = null;
    return held.moved || cancelled ? 'back' : 'tap';
  }
}
