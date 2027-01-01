import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CELL, isFree, nearestFree } from '$lib/rack/grid.js';

vi.mock('$lib/modules/registry.js', async () => (await import('./fakes.js')).fakeRegistry);
vi.stubGlobal('AudioContext', class { state = 'running'; });

const { drawers } = await import('$lib/rack/drawers.svelte.js');
const { history } = await import('$lib/rack/history.svelte.js');
const { moving } = await import('$lib/rack/moving.svelte.js');
const { patching } = await import('$lib/rack/patching.svelte.js');
const { pressing } = await import('$lib/rack/pressing.js');
const { view } = await import('$lib/rack/view.svelte.js');
const { addModule, clearRack, connectPorts, connections, modules } = await import('$lib/store/rack.svelte.js');

const size = { w: 3, h: 4 };
const at = (x: number, y: number) => ({ id: `${x},${y}`, position: { x, y }, size });

describe('grid', () => {
  it('lets machines touch but not overlap', () => {
    const others = [at(3, 0)];
    expect(isFree({ x: 0, y: 0 }, size, others)).toBe(true);
    expect(isFree({ x: 1, y: 0 }, size, others)).toBe(false);
    expect(isFree({ x: 3, y: 4 }, size, others)).toBe(true);
    expect(isFree({ x: 3, y: 0 }, size, others, '3,0')).toBe(true);
  });

  it('finds the nearest place with room, beside rather than below', () => {
    expect(nearestFree({ x: 2.4, y: -1.2 }, size, [])).toEqual({ x: 2, y: -1 });
    expect(nearestFree({ x: 1, y: 0 }, size, [at(0, 0)])).toEqual({ x: 3, y: 0 });
    expect(nearestFree({ x: -1, y: 0 }, size, [at(0, 0)])).toEqual({ x: -3, y: 0 });
    expect(nearestFree({ x: 1, y: 0 }, size, [at(0, 0)], { gap: 1 })).toEqual({ x: 4, y: 0 });
    expect(nearestFree({ x: 1, y: 0 }, size, [at(0, 0)], { exceptId: '0,0' })).toEqual({ x: 1, y: 0 });
  });

  it('is as near as any place with room, wherever it is asked for', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let round = 0; round < 60; round++) {
      const others = Array.from({ length: 9 }, (_, i) => ({ ...at(random(24) - 12, random(24) - 12), id: String(i) }));
      const wanted = { x: random(200) / 10 - 10, y: random(200) / 10 - 10 };
      const found = nearestFree(wanted, size, others);
      expect(isFree(found, size, others)).toBe(true);
      const distance = (c: { x: number; y: number }) => Math.hypot(c.x - wanted.x, c.y - wanted.y);
      for (let x = -30; x < 30; x++) for (let y = -30; y < 30; y++) {
        if (isFree({ x, y }, size, others)) expect(distance({ x, y })).toBeGreaterThan(distance(found) - 0.05);
      }
    }
  });
});

const WIDE = 1200;
const HIGH = 800;
const mouse = (x: number, y: number, id = 1) => ({ id, x, y, touch: false });
const position = (id: string) => modules.value.find((m) => m.id === id)!.position;
let id: string;

beforeEach(() => {
  clearRack('Wall');
  drawers.close();
  drawers.reach = 0;
  view.resize(WIDE, HIGH);
  view.reset();
  view.slide({ x: -view.x, y: -view.y }); // the wall's corner is the rack's
  id = addModule('fake', { x: 0, y: 0 })!.id;
  history.undo(); history.redo();
});

describe('moving a machine', () => {
  const press = (x: number, y: number, touch = false) =>
    pressing.start({ ...mouse(x, y), touch }, { take: (p) => moving.lift(id, p), waits: true });
  const move = (x: number, y: number, touch = false) => pressing.move({ ...mouse(x, y), touch });
  const drop = (x: number, y: number, touch = false) => pressing.end({ ...mouse(x, y), touch });

  it('follows the hand, aims for the nearest pegs, and moves only when let go', () => {
    press(10, 10);
    move(12, 11);
    expect(moving.current).toBeNull(); // a click isn't a tug
    move(10 + CELL * 2.4, 10 + CELL);
    expect(moving.current!.at).toEqual({ x: 2, y: 1 });
    expect(moving.current!.hand.x).toBeCloseTo(2.4);
    expect(position(id)).toEqual({ x: 0, y: 0 });
    drop(10 + CELL * 2.4, 10 + CELL);
    expect(position(id)).toEqual({ x: 2, y: 1 });
    expect(moving.current).toBeNull();
  });

  it('stays under the hand while the view zooms and slides', () => {
    press(CELL, CELL);
    move(CELL * 2, CELL);
    view.wheel(-1, { x: 500, y: 300 });
    view.slide({ x: 31, y: -17 });
    const { hand, hold } = moving.current!;
    const grip = view.fromRack({ x: (hand.x + hold.x) * CELL, y: (hand.y + hold.y) * CELL });
    expect(grip.x).toBeCloseTo(CELL * 2);
    expect(grip.y).toBeCloseTo(CELL);
    pressing.cancel(1);
  });

  it('lands beside a machine that is in the way, and shows so before it is let go', () => {
    addModule('fake', { x: 5, y: 0 });
    press(0, 0);
    move(CELL * 4, 0);
    expect(moving.current!.at).toEqual({ x: 2, y: 0 });
    drop(CELL * 4, 0);
    expect(position(id)).toEqual({ x: 2, y: 0 });
  });

  it('goes back if the browser takes the pointer away, or on Escape', () => {
    press(0, 0);
    move(CELL * 4, 0);
    pressing.cancel(1);
    expect(moving.current).toBeNull();
    press(0, 0);
    move(CELL * 4, 0);
    moving.cancel();
    drop(CELL * 4, 0);
    expect(position(id)).toEqual({ x: 0, y: 0 });
  });

  it('ignores other pointers', () => {
    press(0, 0);
    move(CELL, 0);
    pressing.move(mouse(CELL * 4, 0, 2));
    pressing.end(mouse(0, 0, 2));
    expect(pressing.start(mouse(0, 0, 2), {})).toBe(false);
    expect(moving.current!.at).toEqual({ x: 1, y: 0 });
    drop(CELL, 0);
  });

  it('is lifted by a finger that rests on it, not by one that slides', () => {
    vi.useFakeTimers();
    press(0, 0, true);
    move(CELL, 0, true);
    vi.advanceTimersByTime(1000);
    expect(moving.current).toBeNull();

    press(0, 0, true);
    move(3, 0, true);
    vi.advanceTimersByTime(1000);
    expect(moving.current?.moduleId).toBe(id);
    move(CELL * 2, 0, true);
    drop(CELL * 2, 0, true);
    expect(position(id)).toEqual({ x: 2, y: 0 });

    press(0, 0, true);
    drop(0, 0, true);
    vi.advanceTimersByTime(1000);
    expect(moving.current).toBeNull(); // a tap lifts nothing later
    vi.useRealTimers();
  });

  it('moves by keys, on past whatever is in the way', () => {
    addModule('fake', { x: 4, y: 0 });
    moving.nudge(id, { x: 1, y: 0 });
    expect(position(id)).toEqual({ x: 1, y: 0 });
    moving.nudge(id, { x: 1, y: 0 });
    expect(position(id)).toEqual({ x: 7, y: 0 });
  });
});

describe('the drawers', () => {
  it('take back a machine that is let go over them, and say so first', () => {
    moving.lift(id, { x: 10, y: 10 });
    moving.moveTo({ x: 200, y: HIGH - 10 });
    expect(moving.current!.away).toBe(false);
    moving.moveTo({ x: 200, y: HIGH + 20 });
    expect([moving.current!.away, moving.drawer, moving.saying]).toEqual([true, 'shape', 'Put away']);
    drawers.reach = 200; // the drawer has come out to meet it
    moving.moveTo({ x: 200, y: HIGH - 150 });
    expect(moving.current!.away).toBe(true);
    moving.moveTo({ x: 200, y: HIGH - 250 });
    expect([moving.current!.away, moving.drawer]).toEqual([false, null]);
    moving.moveTo({ x: 200, y: HIGH + 20 });
    moving.letGo();
    expect(modules.value).toHaveLength(0);
    history.undo();
    expect(position(id)).toEqual({ x: 0, y: 0 });
  });

  it('give out a machine that lands where it was shown to', () => {
    drawers.toggle('listen');
    drawers.reach = 200;
    moving.take('speaker', { x: 1, y: 1 }, { x: 400, y: HIGH - 100 });
    expect([moving.current!.away, moving.drawer]).toEqual([true, 'listen']);
    moving.letGo(); // straight back in
    expect(modules.value).toHaveLength(1);

    moving.take('speaker', { x: 1, y: 1 }, { x: 400, y: HIGH - 100 });
    moving.moveTo({ x: CELL * 7, y: CELL * 2 });
    expect(moving.drawer).toBeNull(); // out of the way
    moving.letGo();
    expect(modules.value[1]).toMatchObject({ type: 'speaker', position: { x: 6, y: 1 } });
    expect(drawers.open).toBe('listen'); // and back for the next one
    expect(moving.droppedFrom(modules.value[1].id)).toEqual({ x: 6, y: 1 });
    expect(moving.droppedFrom(modules.value[1].id)).toBeNull();

    moving.take('speaker', { x: 1, y: 1 }, { x: 400, y: HIGH - 100 });
    moving.moveTo({ x: 360, y: HIGH - 130 });
    expect(moving.current!.away).toBe(true); // not out yet
    moving.moveTo({ x: CELL * 2, y: HIGH - 150 }); // the drawer makes way, so there's wall under it
    expect(moving.current!.away).toBe(false);
    moving.letGo();
    expect(drawers.open).toBeNull(); // it would have covered this one
  });

  it('hang one near the middle of the view, with room around it', () => {
    moving.hang('fake');
    moving.hang('nonsense');
    expect(modules.value).toHaveLength(2);
    const { x, y } = modules.value[1].position;
    expect(Math.hypot((x + 1.5) * CELL - WIDE / 2, (y + 2) * CELL - HIGH / 2)).toBeLessThan(CELL);
    moving.hang('fake');
    expect(modules.value[2].position.x - x).toBe(modules.value[2].position.y === y ? 4 * Math.sign(modules.value[2].position.x - x) : modules.value[2].position.x - x);
  });
});

describe('a machine over a cable', () => {
  const jack = (moduleId: string, portId: string, x: number, y: number) => patching.setPortPosition({ moduleId, portId }, { x: x * CELL, y: y * CELL });
  let end: string;
  beforeEach(() => {
    end = addModule('speaker', { x: 12, y: 0 })!.id;
    connectPorts({ moduleId: id, portId: 'out' }, { moduleId: end, portId: 'in' }, { colour: 2 });
    jack(id, 'out', 2.5, 3.5);
    jack(end, 'in', 12.5, 3.5);
  });
  const wires = () => connections.value.map((c) => `${c.from.moduleId === id ? 'a' : 'm'}>${c.to.moduleId === end ? 'z' : 'm'}`).sort();

  it('is wired into the middle, in one step', () => {
    moving.take('fake', { x: 1, y: 1 }, { x: 0, y: HIGH + 10 });
    moving.moveTo({ x: 7 * CELL, y: 4 * CELL });
    expect(moving.current!.into).toMatchObject({ in: 'in', out: 'out' });
    expect(moving.saying).toBe('Wire it in');
    moving.letGo();
    expect(wires()).toEqual(['a>m', 'm>z']);
    expect(connections.value[0].colour).toBe(2);
    history.undo();
    expect([modules.value.length, wires()]).toEqual([2, ['a>z']]);
  });

  it('is left alone if it has no way through, is already wired, or only brushes the cable', () => {
    moving.take('keys', { x: 1, y: 1 }, { x: 0, y: HIGH + 10 });
    moving.moveTo({ x: 7 * CELL, y: 4 * CELL });
    expect(moving.current!.into).toBeNull();
    moving.cancel();
    moving.take('fake', { x: 1, y: 1 }, { x: 0, y: HIGH + 10 });
    moving.moveTo({ x: 7 * CELL, y: 7.5 * CELL });
    expect(moving.current!.into).toBeNull();
    moving.cancel();
    moving.lift(end, { x: 12.5 * CELL, y: CELL });
    moving.moveTo({ x: 7 * CELL, y: 4 * CELL });
    expect(moving.current!.into).toBeNull();
    moving.cancel();
  });

  it('wires in one that was hanging loose on the wall', () => {
    const loose = addModule('fake', { x: 5, y: 8 })!.id;
    moving.lift(loose, { x: 6 * CELL, y: 9 * CELL });
    moving.moveTo({ x: 7 * CELL, y: 4 * CELL });
    moving.letGo();
    expect(wires()).toEqual(['a>m', 'm>z']);
    history.undo();
    expect([position(loose), wires()]).toEqual([{ x: 5, y: 8 }, ['a>z']]);
  });
});

describe('the edge of the wall', () => {
  it('draws the wall along only after a hand with something has lingered there', () => {
    pressing.start(mouse(400, 300), { take: (p) => moving.lift(id, p) });
    pressing.move(mouse(WIDE - 5, 300));
    const { x } = view;
    pressing.slide(mouse(WIDE - 5, 300), 0.2);
    expect(view.x).toBe(x);
    pressing.slide(mouse(WIDE - 5, 300), 0.2);
    expect(view.x).toBeLessThan(x - 50);
    const now = view.x;
    pressing.slide(mouse(600, 300), 1);
    pressing.slide(mouse(600, HIGH + 20), 1); // it's after the drawers
    expect(view.x).toBe(now);
    pressing.cancel(1);
  });
});
