/** Knobs and wheels that only rest on a setting. They resist, then drop into the next. */

/** How far towards the next setting it is pulled before it drops in, as a share of the way. */
const GIVE = 0.62;
/** How much of that the pointer shows while it still resists. */
const LEAN = 0.34;

/** The setting it is in when a hand has pulled it to `at`, counted in settings. */
export function settingAt(at: number, now: number): number {
  return Math.abs(at - now) < GIVE ? now : Math.round(at);
}

/** Where the pointer is meanwhile: in its setting, leaning with the hand. */
export const leaning = (at: number, now: number): number => now + (at - now) * LEAN;

/** How far to drag through them all, in pixels. Few settings lie further apart than many. */
export const sweepOf = (count: number): number => (count - 1) * Math.max(17, Math.min(34, 190 / (count - 1)));

/** The turn between two settings, in degrees, as rotary switches have it. */
export const turnBetween = (count: number): number =>
  count === 2 ? 60 : Math.min(330 / (count - 1), Math.max(30, Math.min(50, 216 / (count - 1))));

/** The angle a setting is printed at. 0 is straight up, and they lie evenly around it. */
export const angleOfSetting = (index: number, count: number): number => (index - (count - 1) / 2) * turnBetween(count);

/** Where a setting's name is printed: one end or the middle of it, and how wide it is. */
export interface Print {
  x: number;
  y: number;
  /** Which way it runs from there: 1 to the right, -1 to the left, 0 both ways. */
  side: number;
  wide: number;
}

/** The setting whose name is nearest to a press. */
export function settingPressed(x: number, y: number, prints: Print[]): number {
  const away = prints.map((p) => {
    const [from, to] = p.side ? [Math.min(p.x, p.x + p.side * p.wide), Math.max(p.x, p.x + p.side * p.wide)] : [p.x - p.wide / 2, p.x + p.wide / 2];
    return Math.hypot(Math.max(from - x, 0, x - to), y - p.y);
  });
  return away.indexOf(Math.min(...away));
}

/** A wheel's small movements added up, so a trackpad clicks as steadily as a mouse. */
export class Notches {
  private left = 0;
  private last = 0;

  /** How many settings to go: up is more. */
  add(deltaY: number, now: number): number {
    if (now - this.last > 250 || deltaY * this.left < 0) this.left = 0;
    this.last = now;
    this.left += deltaY;
    const notch = 50;
    // A mouse's own notch is always one, whatever size the browser gives it
    if (Math.abs(deltaY) >= notch) {
      this.left = 0;
      return -Math.sign(deltaY);
    }
    const steps = Math.trunc(this.left / notch);
    this.left -= steps * notch;
    return -steps || 0;
  }
}
