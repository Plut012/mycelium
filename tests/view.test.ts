import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/modules/registry.js', async () => (await import('./fakes.js')).fakeRegistry);
vi.mock('$lib/rack/storage.js', async () => (await import('./fakes.js')).fakeStorage);
vi.stubGlobal('AudioContext', class { state = 'running'; });

const { view } = await import('$lib/rack/view.svelte.js');
const { addModule, newRack } = await import('$lib/store/rack.svelte.js');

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
    view.touchStart([finger(1, 150, 100), finger(2, 250, 100)], false);
    view.touchMove([finger(1, 125, 100), finger(2, 275, 100)]);
    expect(view.zoom).toBeCloseTo(1.5);
    close(under(200, 100), before);
    // Lifting one finger doesn't turn the pinch into a pan
    view.touchEnd([finger(1, 125, 100)]);
    const { x, y } = view;
    view.touchMove([finger(1, 300, 300)]);
    expect([view.x, view.y]).toEqual([x, y]);
  });

  it('pans with one finger, but not from a module', () => {
    view.touchStart([finger(1, 10, 10)], false);
    view.touchMove([finger(1, 50, 50)]);
    expect([view.x, view.y]).toEqual([0, 0]);
    view.touchStart([finger(1, 10, 10)], true);
    view.touchMove([finger(1, 50, 30)]);
    expect([view.x, view.y]).toEqual([40, 20]);
  });

  it('resets on a double tap, but not after a slide or a slow second tap', () => {
    const tap = (slide = 0) => {
      view.touchStart([finger(1, 10, 10)], true);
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
    expect([view.zoom, view.x, view.y]).toEqual([1, 0, 0]);
  });

  it('shows every module, however big the patch, and never closer than 100%', () => {
    newRack();
    addModule('fake', { x: 2, y: 1 }); // 3 × 4 cells of 72px
    view.resize(1000, 800);
    view.showAll();
    expect([view.zoom, view.x, view.y]).toEqual([1, -144, -72]);

    addModule('fake', { x: 47, y: 1 });
    view.resize(360, 800);
    view.showAll();
    expect(view.zoom).toBeCloseTo(0.104, 3);
    close(under(0, 0), [144, 72]);
    close(under(360, 0), [50 * 72, 72]);
    view.wheel(100, { x: 0, y: 0 }); // no further out than that
    expect(view.zoom).toBeCloseTo(0.104, 3);
  });
});
