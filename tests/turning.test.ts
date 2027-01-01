import { beforeEach, describe, expect, it } from 'vitest';
import { keyTurn, SWEEP, Turn } from '$lib/rack/turning.js';

const finger = (clientY: number, pointerId = 1) =>
  ({ pointerId, pointerType: 'touch', clientY, movementY: 999 });
const mouse = (movementY: number) =>
  ({ pointerId: 9, pointerType: 'mouse', clientY: 50, movementY });

let turn: Turn;
beforeEach(() => { turn = new Turn(); });

describe('turning', () => {
  it('sweeps the whole range, up for more, and stops at the ends', () => {
    turn.start(finger(500), 0);
    expect(turn.move(finger(500 - SWEEP / 2), 0, 10)).toBe(5);
    expect(turn.move(finger(500 - SWEEP), 0, 10)).toBe(10);
    expect(turn.move(finger(0), 0, 10)).toBe(10);
    expect(turn.move(finger(900), 0, 10)).toBe(0);
  });

  it('turns on every drag, by finger, mouse and finger again', () => {
    let value = 0;
    for (let i = 1; i <= 5; i++) {
      turn.start(finger(300, i), value);
      value = turn.move(finger(280, i), 0, 1)!;
      expect(value).toBeCloseTo(i * 0.1);
      expect(turn.end(finger(280, i))).toBe(true);
    }
    turn.start(mouse(0), value);
    turn.move(mouse(-10), 0, 1);
    expect(turn.move(mouse(-10), 0, 1)).toBeCloseTo(0.6);
    turn.end(mouse(0));
    turn.start(finger(300), 0.6);
    expect(turn.move(finger(320), 0, 1)).toBeCloseTo(0.5);
  });

  it('ignores other pointers, and any pointer once let go', () => {
    expect(turn.move(finger(100), 0, 1)).toBeNull();
    turn.start(finger(300), 0.5);
    expect(turn.move(finger(0, 2), 0, 1)).toBeNull();
    expect(turn.end(finger(0, 2))).toBe(false);
    expect(turn.move(finger(280), 0, 1)).toBeCloseTo(0.6);
    turn.end(finger(280));
    expect(turn.move(finger(200), 0, 1)).toBeNull();
  });

  it('is not jammed by a release that never came', () => {
    turn.start(mouse(0), 0.2);
    turn.start(finger(300), 0.2);
    expect(turn.move(finger(280), 0, 1)).toBeCloseTo(0.3);
  });

  it('keeps small steps a panel rounds away', () => {
    turn.start(finger(300), 4); // an octave knob, 1 to 7
    for (let y = 299; y > 266; y--) turn.move(finger(y), 1, 7);
    expect(turn.move(finger(266), 1, 7)).toBeCloseTo(5.02);
  });
});

it('turns by the arrow keys, Home and End, and leaves every other key alone', () => {
  expect(keyTurn('ArrowUp', 0.5, 0.1)).toBeCloseTo(0.6);
  expect(keyTurn('ArrowLeft', 0.05, 0.1)).toBe(0);
  expect([keyTurn('Home', 0.5, 0.1), keyTurn('End', 0.5, 0.1)]).toEqual([0, 1]);
  expect(keyTurn('a', 0.5, 0.1)).toBeNull();
});
