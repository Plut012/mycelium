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
  /** A little switch. Light: snaps across and ticks against its stop. */
  bat: { stiffness: 1500, damping: 30, stops: { min: -1, max: 1, bounce: 0.3 } },
  /** The big switch on the front. A heavy arm over a strong spring: it lands hard. */
  paddle: { stiffness: 720, damping: 18, stops: { min: -1, max: 1, bounce: 0.34 } },
  /** Copper blades swinging into their jaws. Takes its time, lands with a knock. */
  knife: { stiffness: 420, damping: 11, stops: { min: -1, max: 1, bounce: 0.36 } },
  /** A sheet metal cover on a weak spring. 1 is open. */
  guard: { stiffness: 260, damping: 13, stops: { min: 0, max: 1, bounce: 0.42 } },
  /** A knob that clunks: once it gives, it drops into the next setting and rings there. */
  selector: { stiffness: 2100, damping: 47 },
  /** A ribbed wheel. It clicks from number to number, lightly. */
  wheel: { stiffness: 1300, damping: 58 },
  /** A big push button: a stiff spring and a hard floor. 1 is pressed. */
  button: { stiffness: 900, damping: 30, stops: { min: 0, max: 1, bounce: 0.25 } },
  /** A wah's rocking plate: heavy, and stiff enough to stay where it's parked. */
  treadle: { stiffness: 320, damping: 27 },
  /** A whole machine, drawn onto its pegs. */
  machine: { stiffness: 520, damping: 36 },
  /** A plug in the hand: it trails a little, and clicks home into a jack. */
  plug: { stiffness: 1500, damping: 62 },
  /** The slack of a cable: it swings a few times before it hangs still. */
  cable: { stiffness: 95, damping: 5.5 },
  /** A full drawer on its runners: slow to start, and it knocks at the end. */
  drawer: { stiffness: 230, damping: 24, stops: { min: 0, max: 1, bounce: 0.22 } },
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
