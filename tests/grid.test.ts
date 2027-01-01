import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CELL, findGap, isFree } from '$lib/rack/grid.js';

vi.mock('$lib/modules/registry.js', async () => (await import('./fakes.js')).fakeRegistry);
vi.mock('$lib/rack/storage.js', async () => (await import('./fakes.js')).fakeStorage);
vi.stubGlobal('AudioContext', class { state = 'running'; });

const { moving } = await import('$lib/rack/moving.svelte.js');
const { placeModule } = await import('$lib/rack/placing.js');
const { view } = await import('$lib/rack/view.svelte.js');
const { addModule, modules, newRack } = await import('$lib/store/rack.svelte.js');

const size = { w: 3, h: 4 };
const at = (x: number, y: number) => ({ id: `${x},${y}`, position: { x, y }, size });

describe('grid', () => {
  it('lets modules touch but not overlap', () => {
    const others = [at(3, 0)];
    expect(isFree({ x: 0, y: 0 }, size, others)).toBe(true);
    expect(isFree({ x: 1, y: 0 }, size, others)).toBe(false);
    expect(isFree({ x: 3, y: 4 }, size, others)).toBe(true);
    expect(isFree({ x: 3, y: 0 }, size, others, '3,0')).toBe(true);
  });

  it('finds the first place with a gap around it, left to right and then down', () => {
    expect(findGap(size, [])).toEqual({ x: 0, y: 0 });
    expect(findGap(size, [at(0, 0)])).toEqual({ x: 4, y: 0 });
    expect(findGap(size, [at(0, 0), at(6, 0)])).toEqual({ x: 10, y: 0 });
    expect(findGap(size, [at(0, 0), at(8, 0)])).toEqual({ x: 4, y: 0 });
    expect(findGap({ w: 24, h: 1 }, [at(0, 0)])).toEqual({ x: 0, y: 5 });
  });

  it('never runs out of gaps', () => {
    const full = [{ id: 'big', position: { x: 0, y: 0 }, size: { w: 24, h: 16 } }];
    expect(findGap(size, full)).toEqual({ x: 0, y: 17 });
  });
});

describe('moving a module', () => {
  const pointer = (x: number, y: number, pointerId = 1) => ({ pointerId, clientX: x, clientY: y });
  const position = (id: string) => modules.value.find((m) => m.id === id)!.position;
  let id: string;

  beforeEach(() => {
    newRack();
    view.reset();
    id = addModule('fake', { x: 0, y: 0 })!.id;
  });

  it('follows the hand, aims for the nearest pegs, and moves only when dropped', () => {
    moving.press(pointer(10, 10), id);
    expect(moving.current).toBeNull(); // a click isn't a tug
    moving.move(pointer(10 + CELL * 2.4, 10 + CELL));
    expect(moving.current).toMatchObject({ at: { x: 2, y: 1 }, valid: true });
    expect(moving.positionOf(modules.value[0])).toEqual({ x: 2.4, y: 1 });
    expect(position(id)).toEqual({ x: 0, y: 0 });
    moving.drop(pointer(0, 0));
    expect(position(id)).toEqual({ x: 2, y: 1 });
    expect(moving.current).toBeNull();
  });

  it('goes anywhere on the wall, at any zoom', () => {
    for (let i = 0; i < 40; i++) view.wheel(-1, { x: 0, y: 0 }); // 200%
    moving.press(pointer(0, 0), id);
    moving.move(pointer(CELL * 2 * 3, 0));
    expect(moving.current!.at).toEqual({ x: 3, y: 0 });
    moving.move(pointer(CELL * 2 * -4, CELL * 2 * -2));
    moving.drop(pointer(0, 0));
    expect(position(id)).toEqual({ x: -4, y: -2 });
  });

  it('goes back if another module is in the way', () => {
    addModule('fake', { x: 5, y: 0 });
    moving.press(pointer(0, 0), id);
    moving.move(pointer(CELL * 4, 0));
    expect(moving.current!.valid).toBe(false);
    moving.drop(pointer(0, 0));
    expect(position(id)).toEqual({ x: 0, y: 0 });
  });

  it('goes back if the browser takes the pointer away', () => {
    moving.press(pointer(0, 0), id);
    moving.move(pointer(CELL * 4, 0));
    moving.cancel(pointer(0, 0));
    expect(moving.current).toBeNull();
    expect(position(id)).toEqual({ x: 0, y: 0 });
  });

  it('ignores other pointers', () => {
    moving.press(pointer(0, 0), id);
    moving.move(pointer(CELL, 0));
    moving.move(pointer(CELL * 4, 0, 2));
    moving.drop(pointer(0, 0, 2));
    expect(moving.current!.at).toEqual({ x: 1, y: 0 });
    moving.drop(pointer(0, 0));
  });

  it('is lifted by a finger that holds it, not by one that slides', () => {
    vi.useFakeTimers();
    const finger = (x: number) => ({ ...pointer(x, 0), pointerType: 'touch' });
    moving.press(finger(0), id);
    moving.move(finger(CELL));
    vi.advanceTimersByTime(1000);
    expect(moving.current).toBeNull();

    moving.press(finger(0), id);
    moving.move(finger(3));
    vi.advanceTimersByTime(1000);
    expect(moving.current?.moduleId).toBe(id);
    moving.move(finger(CELL * 2));
    moving.drop(finger(CELL * 2));
    expect(position(id)).toEqual({ x: 2, y: 0 });

    moving.press(finger(0), id);
    moving.drop(finger(0));
    vi.advanceTimersByTime(1000);
    expect(moving.current).toBeNull(); // a tap lifts nothing later
    vi.useRealTimers();
  });

  it('puts a new module in the first gap', () => {
    placeModule('fake');
    placeModule('nonsense');
    expect(modules.value.map((m) => m.position)).toEqual([{ x: 0, y: 0 }, { x: 4, y: 0 }]);
  });
});
