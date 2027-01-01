/** How physical parts move: weight, end stops and detents. No visuals. */

export interface Feel {
  /** Pull toward the target. Higher is quicker. */
  stiffness: number;
  /** Friction. Below 2·√stiffness the part swings past and settles. */
  damping: number;
  /** Hard stops the part knocks against, and how much speed survives the knock. */
  stops?: { min: number; max: number; bounce: number };
}

export const FEEL = {
  /** Follows the hand closely, a touch behind it. */
  knob: { stiffness: 1100, damping: 58 },
  /** Swings up in about a third of a second and overshoots slightly. */
  needle: { stiffness: 150, damping: 17, stops: { min: -0.02, max: 1.06, bounce: 0.2 } },
  /** Light: snaps across and ticks against its stop. */
  bat: { stiffness: 1500, damping: 30, stops: { min: -1, max: 1, bounce: 0.3 } },
  /** Heavy: takes its time, lands with a knock. */
  lever: { stiffness: 420, damping: 11, stops: { min: -1, max: 1, bounce: 0.36 } },
} satisfies Record<string, Feel>;

const STEP = 1 / 480;

export class Spring {
  velocity = 0;
  target: number;

  constructor(public position: number, private feel: Feel) {
    this.target = position;
  }

  /** Put the part somewhere at once, as a hand does. */
  place(position: number): void {
    this.position = this.target = position;
    this.velocity = 0;
  }

  /** Advance by some seconds. Long gaps, such as a hidden tab, are cut short. */
  step(seconds: number): void {
    const { stiffness, damping, stops } = this.feel;
    for (let left = Math.min(seconds, 0.1); left > 0; left -= STEP) {
      const dt = Math.min(STEP, left);
      this.velocity += (stiffness * (this.target - this.position) - damping * this.velocity) * dt;
      this.position += this.velocity * dt;
      if (stops && (this.position < stops.min || this.position > stops.max)) {
        this.position = Math.max(stops.min, Math.min(stops.max, this.position));
        this.velocity *= -stops.bounce;
      }
    }
  }

  get settled(): boolean {
    return Math.abs(this.target - this.position) < 0.0005 && Math.abs(this.velocity) < 0.005;
  }
}

/** Evenly spaced resting places across a range, ends included. */
export function detents(min: number, max: number, count = 11): number[] {
  return Array.from({ length: count }, (_, i) => min + ((max - min) * i) / (count - 1));
}

/** Pull a value into a detent when it is close to one. Anything between stays reachable. */
export function catchDetent(value: number, marks: number[], grip: number): number {
  return marks.find((m) => Math.abs(m - value) <= grip) ?? value;
}

/** How many detents lie at or below a value. When this changes, one was crossed. */
export function detentsPassed(value: number, marks: number[]): number {
  return marks.filter((m) => m <= value + 1e-9).length;
}
