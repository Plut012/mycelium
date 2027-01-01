import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/modules/registry.js', async () => (await import('./fakes.js')).fakeRegistry);
vi.stubGlobal('AudioContext', class { state = 'running'; });

import { CELL } from '$lib/rack/grid.js';
const { drawers } = await import('$lib/rack/drawers.svelte.js');
const { view } = await import('$lib/rack/view.svelte.js');
const { addModule, clearRack } = await import('$lib/store/rack.svelte.js');

const finger = (id: number, x: number, y: number) => ({ id, x, y });
/** The rack position showing at a point in the viewport. */
const under = (x: number, y: number) => [(x - view.x) / view.zoom, (y - view.y) / view.zoom];
const close = (a: number[], b: number[]) => a.forEach((n, i) => expect(n).toBeCloseTo(b[i]));

let now = 0;
beforeEach(() => {
  now += 10_000;
  vi.spyOn(Date, 'now').mockImplementation(() => now);
  view.touchEnd([]);
  view.reset();
});

describe('view', () => {
  it('zooms with the wheel around the cursor, within limits', () => {
    const before = under(300, 200);
    view.wheel(-100, { x: 300, y: 200 });
    expect(view.zoom).toBeCloseTo(1.1);
    close(under(300, 200), before);
    for (let i = 0; i < 40; i++) view.wheel(-100, { x: 0, y: 0 });
    expect(view.zoom).toBe(2);
    for (let i = 0; i < 40; i++) view.wheel(100, { x: 0, y: 0 });
    expect(view.zoom).toBe(0.3);
  });

  it('zooms between two fingers, wherever they land', () => {
    const before = under(200, 100);
    view.touchStart([finger(1, 150, 100), finger(2, 250, 100)]);
    view.touchMove([finger(1, 125, 100), finger(2, 275, 100)]);
    expect(view.zoom).toBeCloseTo(1.5);
    close(under(200, 100), before);
    // Lifting one finger doesn't turn the pinch into a pan
    view.touchEnd([finger(1, 125, 100)]);
    const { x, y } = view;
    view.touchMove([finger(1, 300, 300)]);
    expect([view.x, view.y]).toEqual([x, y]);
  });

  it('slides with one finger, and with two', () => {
    const { x, y } = view;
    view.touchStart([finger(1, 10, 10)]);
    view.touchMove([finger(1, 50, 30)]);
    expect([view.x - x, view.y - y]).toEqual([40, 20]);
    view.touchStart([finger(1, 0, 0), finger(2, 100, 0)]);
    view.touchMove([finger(1, 7, 9), finger(2, 107, 9)]);
    expect([view.x - x, view.y - y]).toEqual([47, 29]);
    expect(view.zoom).toBe(1);
  });

  it('shows everything on a double tap, but not after a slide or a slow second tap', () => {
    const tap = (slide = 0) => {
      view.touchStart([finger(1, 10, 10)]);
      if (slide) view.touchMove([finger(1, 10 + slide, 10)]);
      view.touchEnd([]);
    };
    view.wheel(-100, { x: 0, y: 0 });
    tap(20);
    now += 100;
    tap();
    expect(view.zoom).toBeCloseTo(1.1);
    now += 1000;
    tap();
    expect(view.zoom).toBeCloseTo(1.1);
    now += 100;
    tap();
    expect(view.zoom).toBe(1);
  });

  it('shows every module, however big the patch, and never closer than 100%', () => {
    clearRack('Wall');
    addModule('fake', { x: 2, y: 1 }); // 3 × 4 cells
    view.resize(1000, 800);
    view.showAll();
    expect(view.zoom).toBe(1);
    expect(under(500, 0)[0]).toBeCloseTo(3.5 * CELL); // centred

    addModule('fake', { x: 47, y: 1 });
    view.resize(360, 800);
    view.showAll();
    expect(view.zoom).toBeCloseTo(0.103, 2);
    expect(under(0, 0)[0]).toBeLessThan(2 * CELL);
    expect(under(360, 0)[0]).toBeGreaterThan(50 * CELL);
    const { zoom } = view;
    view.wheel(100, { x: 0, y: 0 }); // no further out than that
    expect(view.zoom).toBe(zoom);
  });

  it('comes close to a machine, and back to the whole wall', () => {
    clearRack('Wall');
    const first = addModule('fake', { x: 0, y: 0 })!;
    addModule('fake', { x: 30, y: 0 });
    view.resize(390, 700);
    view.open(); // nothing here is an instrument, so it shows everything
    expect([view.cramped, view.overview, view.cameFrom]).toEqual([true, true, null]);

    view.lookAt(first.id);
    expect(view.zoom).toBe(1);
    expect(view.overview).toBe(false);
    view.wholeWall();
    expect([view.overview, view.cameFrom?.id]).toEqual([true, first.id]);
    view.wholeWall();
    expect([view.overview, view.zoom]).toEqual([false, 1]);
    view.wholeWall();

    // Two taps on a machine do the same
    view.touchStart([finger(1, 50, 50)], first.id);
    view.touchEnd([]);
    now += 100;
    view.touchStart([finger(1, 50, 50)], first.id);
    expect(view.zoom).toBe(1);
  });

  it('goes back to exactly where it was, or closer if it was nowhere', () => {
    clearRack('Wall');
    addModule('fake', { x: 0, y: 0 });
    addModule('fake', { x: 30, y: 12 });
    view.resize(1200, 800);
    view.open();
    view.wholeWall({ x: 600, y: 400 }); // it opened on everything, so there's nothing to go back to
    expect([view.zoom, view.overview]).toEqual([1, false]);
    view.slide({ x: 123, y: -45 });
    const was = [view.zoom, view.x, view.y];
    view.wholeWall();
    expect(view.zoom).toBeLessThan(0.6);
    view.wholeWall();
    expect([view.zoom, view.x, view.y]).toEqual(was);
    view.wholeWall();
    view.slide({ x: 200, y: 0 }); // not everything any more
    view.wholeWall();
    expect(view.overview).toBe(true);
  });

  it('keeps clear of an open drawer', () => {
    clearRack('Wall');
    const { id } = addModule('fake', { x: 0, y: 9 })!;
    view.resize(1200, 800);
    view.reset();
    drawers.toggle('play');
    drawers.reach = 300;
    view.reveal(id);
    expect(view.fromRack({ x: 0, y: 13 * CELL }).y).toBeLessThanOrEqual(500);
    drawers.close();
  });

  it('slides no further than it must to bring a module into view', () => {
    clearRack('Wall');
    addModule('fake', { x: 0, y: 0 });
    const far = addModule('fake', { x: 20, y: 0 })!;
    view.resize(800, 600);
    view.reset();
    const { y } = view;
    view.reveal(far.id);
    expect(view.zoom).toBe(1);
    expect(view.y).toBe(y);
    expect(under(800, 0)[0]).toBeCloseTo(23 * CELL + CELL / 3);
  });
});
